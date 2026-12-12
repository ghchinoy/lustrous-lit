import { describe, expect, it, vi } from "vitest";
import { css, fixture } from "../../test/fixture.js";
import "./lustrous-video-lightbox.js";
import { captureLightboxOriginRect, type LustrousVideoLightbox } from "./lustrous-video-lightbox.js";

const POSTER = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#0f766e"/></svg>')}`;

async function makeVideo(): Promise<string> {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 90;
  const ctx = c.getContext("2d")!;
  const rec = new MediaRecorder(c.captureStream(15), { mimeType: "video/webm" });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r));
  rec.start();
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = `hsl(${i * 40} 70% 50%)`;
    ctx.fillRect(0, 0, 160, 90);
    await new Promise((r) => setTimeout(r, 50));
  }
  rec.stop();
  await done;
  return URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
}

const video = (el: LustrousVideoLightbox) => el.shadowRoot!.querySelector("video");
const dlg = (el: LustrousVideoLightbox) => el.shadowRoot!.querySelector("dialog")!;

describe("lustrous-video-lightbox", () => {
  it("renders a labelled native video with controls, poster ambient backdrop, ambient-cross-origin, and optional captions track", async () => {
    expect(typeof captureLightboxOriginRect).toBe("function");
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox heading="Product walkthrough" poster="${POSTER}" ambient-cross-origin="anonymous" captions-src="data:text/vtt,WEBVTT" src="about:blank#x" autoplay="false" open></lustrous-video-lightbox>`,
    );
    const v = video(el)!;
    expect(v.controls).toBe(true);
    expect(v.getAttribute("aria-label")).toBe("Product walkthrough");
    expect(v.poster).toBe(POSTER);
    expect(v.querySelector("track")?.getAttribute("kind")).toBe("captions");
    expect(css(v, "display")).toBe("block");
    const ambient = el.shadowRoot!.querySelector<HTMLImageElement>(".ambient")!;
    expect(ambient.src).toBe(POSTER);
    expect(ambient.getAttribute("crossorigin")).toBe("anonymous");
    expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
    expect(dlg(el).getAttribute("aria-modal")).toBe("true");
    el.open = false;
    await el.updateComplete;
    expect(dlg(el).hasAttribute("aria-modal")).toBe(false);
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it.skipIf(typeof MediaRecorder === "undefined")(
    "loads media, fires load, autoplays when opened, and pauses on close",
    async () => {
      const src = await makeVideo();
      const el = await fixture<LustrousVideoLightbox>(`<lustrous-video-lightbox></lustrous-video-lightbox>`);
      const loaded = new Promise((r) => el.addEventListener("load", r, { once: true }));
      el.src = src;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector(".loading")).toBeTruthy();

      const play = vi.spyOn(HTMLMediaElement.prototype, "play");
      el.open = true;
      await loaded;
      await el.updateComplete;
      expect(play).toHaveBeenCalled();
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      expect(css(video(el)!, "display")).toBe("block");

      const pause = vi.spyOn(HTMLMediaElement.prototype, "pause");
      el.open = false;
      await el.updateComplete;
      expect(pause).toHaveBeenCalled();

      play.mockRestore();
      pause.mockRestore();
      URL.revokeObjectURL(src);
      await expect.poll(() => dlg(el).open).toBe(false);
    },
  );

  it("shows missing-media placeholder when video fails", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox open autoplay="false"></lustrous-video-lightbox>`,
    );
    const failed = new Promise((r) => el.addEventListener("error", r, { once: true }));
    el.src = "data:video/webm;base64,AAAA";
    await failed;
    await el.updateComplete;
    expect(video(el)).toBeNull();
    expect(el.shadowRoot!.querySelector(".missing")).toBeTruthy();
    expect(dlg(el).getAttribute("aria-label")).toBe("Video preview");
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("remounts the video element when src changes, clears failed state on reopen, and replays autoplay while open", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox open autoplay="false" poster="${POSTER}" src="about:blank#first"></lustrous-video-lightbox>`,
    );
    await el.updateComplete;
    const first = video(el);
    expect(first).toBeTruthy();

    el.src = "about:blank#second";
    await el.updateComplete;
    const second = video(el);
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);

    const failed = new Promise((r) => el.addEventListener("error", r, { once: true }));
    el.src = "data:video/webm;base64,AAAA";
    await failed;
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector(".missing")).toBeTruthy();

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
    el.open = true;
    await el.updateComplete;
    expect(video(el)).toBeTruthy();
    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);

    const playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    try {
      const autoEl = await fixture<LustrousVideoLightbox>(
        `<lustrous-video-lightbox open poster="${POSTER}" src="about:blank#one"></lustrous-video-lightbox>`,
      );
      await autoEl.updateComplete;
      const callsBefore = playSpy.mock.calls.length;
      autoEl.src = "about:blank#two";
      await autoEl.updateComplete;
      expect(playSpy.mock.calls.length).toBeGreaterThan(callsBefore);
      const pauseSpy = vi.spyOn(video(autoEl)!, "pause");
      autoEl.open = false;
      await autoEl.updateComplete;
      expect(pauseSpy).toHaveBeenCalledTimes(1);
      pauseSpy.mockRestore();
      await expect.poll(() => dlg(autoEl).open).toBe(false);
    } finally {
      playSpy.mockRestore();
    }
  });
});
