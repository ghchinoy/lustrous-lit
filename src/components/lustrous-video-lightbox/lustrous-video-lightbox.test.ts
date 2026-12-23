import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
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
    "loads media, fires load, autoplays when opted in, and pauses on close",
    async () => {
      const src = await makeVideo();
      const el = await fixture<LustrousVideoLightbox>(`<lustrous-video-lightbox autoplay></lustrous-video-lightbox>`);
      const loaded = new Promise((r) => el.addEventListener("load", r, { once: true }));
      el.src = src;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      expect(video(el)).toBeNull();

      const play = vi.spyOn(HTMLMediaElement.prototype, "play");
      el.open = true;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector(".loading")).toBeTruthy();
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

  it("defaults autoplay to false, keeps video controls visible without a poster, and supports autoplay attribute values", async () => {
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    try {
      const el = await fixture<LustrousVideoLightbox>(
        `<lustrous-video-lightbox open src="about:blank#manual"></lustrous-video-lightbox>`,
      );
      expect(el.autoplay).toBe(false);
      expect(playSpy).not.toHaveBeenCalled();
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      const v = video(el)!;
      expect(v.controls).toBe(true);
      expect(v.classList.contains("hidden")).toBe(false);
      expect(css(v, "display")).toBe("block");

      el.setAttribute("autoplay", "false");
      expect(el.autoplay).toBe(false);
      el.setAttribute("autoplay", "");
      expect(el.autoplay).toBe(true);
      el.setAttribute("autoplay", "true");
      expect(el.autoplay).toBe(true);
      el.removeAttribute("autoplay");
      expect(el.autoplay).toBe(false);

      el.open = false;
      await el.updateComplete;
      await expect.poll(() => dlg(el).open).toBe(false);
    } finally {
      playSpy.mockRestore();
    }
  });

  it("binds muted attribute and live muted property on the video element", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox open muted src="about:blank#muted"></lustrous-video-lightbox>`,
    );
    const v = video(el)!;
    expect(el.muted).toBe(true);
    expect(v.hasAttribute("muted")).toBe(true);
    expect(v.muted).toBe(true);

    el.muted = false;
    await el.updateComplete;
    expect(v.hasAttribute("muted")).toBe(false);
    expect(v.muted).toBe(false);

    el.muted = true;
    await el.updateComplete;
    expect(v.hasAttribute("muted")).toBe(true);
    expect(v.muted).toBe(true);

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("blocks autoplay and keeps controls visible under prefers-reduced-motion: reduce", async () => {
    const origMatchMedia = window.matchMedia.bind(window);
    const matchMediaSpy = vi.spyOn(window, "matchMedia").mockImplementation((query: string) => {
      if (query === "(prefers-reduced-motion: reduce)") {
        return {
          matches: true,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        } as MediaQueryList;
      }
      return origMatchMedia(query);
    });
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    try {
      const el = await fixture<LustrousVideoLightbox>(
        `<lustrous-video-lightbox open autoplay src="about:blank#reduced"></lustrous-video-lightbox>`,
      );
      expect(el.autoplay).toBe(true);
      expect(playSpy).not.toHaveBeenCalled();
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      const v = video(el)!;
      expect(v.classList.contains("hidden")).toBe(false);
      expect(css(v, "display")).toBe("block");

      el.src = "about:blank#reduced-2";
      await el.updateComplete;
      expect(playSpy).not.toHaveBeenCalled();

      el.open = false;
      await el.updateComplete;
      await expect.poll(() => dlg(el).open).toBe(false);
    } finally {
      playSpy.mockRestore();
      matchMediaSpy.mockRestore();
    }
  });

  it("clears loading state and fires load once when loadedmetadata fires", async () => {
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    try {
      const el = await fixture<LustrousVideoLightbox>(
        `<lustrous-video-lightbox open autoplay src="about:blank#meta"></lustrous-video-lightbox>`,
      );
      expect(el.shadowRoot!.querySelector(".loading")).toBeTruthy();
      expect(video(el)!.classList.contains("hidden")).toBe(true);

      let loadCount = 0;
      el.addEventListener("load", () => {
        loadCount += 1;
      });
      video(el)!.dispatchEvent(new Event("loadedmetadata"));
      await el.updateComplete;
      expect(loadCount).toBe(1);
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      expect(video(el)!.classList.contains("hidden")).toBe(false);
      expect(css(video(el)!, "display")).toBe("block");

      video(el)!.dispatchEvent(new Event("loadeddata"));
      await el.updateComplete;
      expect(loadCount).toBe(1);

      el.open = false;
      await el.updateComplete;
      await expect.poll(() => dlg(el).open).toBe(false);
    } finally {
      playSpy.mockRestore();
    }
  });

  it("renders optional descriptions track without default attribute", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox open src="about:blank#desc" descriptions-src="data:text/vtt,WEBVTT" descriptions-label="Scene descriptions" descriptions-srclang="fr"></lustrous-video-lightbox>`,
    );
    const v = video(el)!;
    const descTrack = v.querySelector('track[kind="descriptions"]');
    expect(descTrack).toBeTruthy();
    expect(descTrack!.getAttribute("src")).toBe("data:text/vtt,WEBVTT");
    expect(descTrack!.getAttribute("label")).toBe("Scene descriptions");
    expect(descTrack!.getAttribute("srclang")).toBe("fr");
    expect(descTrack!.hasAttribute("default")).toBe(false);

    el.descriptionsSrc = undefined;
    await el.updateComplete;
    expect(v.querySelector('track[kind="descriptions"]')).toBeNull();

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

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
        `<lustrous-video-lightbox open autoplay poster="${POSTER}" src="about:blank#one"></lustrous-video-lightbox>`,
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

  it("mounts 0 video, track, or ambient elements and triggers 0 network requests across 20 closed lightboxes", async () => {
    const runId = `video-closed-${Date.now()}`;
    const markup = Array.from(
      { length: 20 },
      (_, i) =>
        `<lustrous-video-lightbox heading="Clip ${i}" src="/media/${runId}-${i}.mp4" poster="/media/${runId}-poster-${i}.jpg" captions-src="/media/${runId}-captions-${i}.vtt" descriptions-src="/media/${runId}-desc-${i}.vtt"><button slot="trigger">Open ${i}</button></lustrous-video-lightbox>`,
    ).join("");
    const wrap = await fixture<HTMLElement>(`<div>${markup}</div>`);
    const items = [...wrap.querySelectorAll<LustrousVideoLightbox>("lustrous-video-lightbox")];
    await Promise.all(items.map((el) => el.updateComplete));

    for (const el of items) {
      expect(video(el)).toBeNull();
      expect(el.videoElement).toBeUndefined();
      expect(el.shadowRoot!.querySelector("track")).toBeNull();
      expect(el.shadowRoot!.querySelector(".ambient-layer")).toBeNull();
      expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();
      expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
      expect(el.shadowRoot!.querySelector(".missing")).toBeNull();
    }

    // Mutating src, poster, and captions-src while closed must not mount media or fire requests.
    items[0].src = `/media/${runId}-updated.mp4`;
    items[0].poster = `/media/${runId}-poster-updated.jpg`;
    items[0].captionsSrc = `/media/${runId}-captions-updated.vtt`;
    await items[0].updateComplete;
    expect(video(items[0])).toBeNull();
    expect(items[0].shadowRoot!.querySelector(".ambient")).toBeNull();

    await new Promise((r) => setTimeout(r, 50));
    const entries = performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.includes(`/media/${runId}-`));
    expect(entries).toHaveLength(0);
  });

  it("keeps video mounted during exit transition, unmounts after close completes, and reloads cleanly on reopen", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox heading="Demo" poster="${POSTER}" captions-src="data:text/vtt,WEBVTT" src="about:blank#reopen" autoplay="false"></lustrous-video-lightbox>`,
    );
    expect(video(el)).toBeNull();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeNull();

    el.open = true;
    await el.updateComplete;
    expect(video(el)).toBeTruthy();
    expect(video(el)!.querySelector("track")).toBeTruthy();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();

    let loadCount = 0;
    el.addEventListener("load", () => {
      loadCount += 1;
    });
    video(el)!.dispatchEvent(new Event("loadedmetadata"));
    await el.updateComplete;
    expect(loadCount).toBe(1);

    const closeDone = new Promise<void>((resolve) => {
      el.addEventListener(
        "lustrous-open-change-complete",
        (e) => {
          if (!e.detail.open) resolve();
        },
        { once: true },
      );
    });
    el.open = false;
    await el.updateComplete;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      expect(dlg(el).open).toBe(true);
      expect(video(el)).toBeTruthy();
      expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();
    }

    await closeDone;
    await el.updateComplete;
    expect(dlg(el).open).toBe(false);
    expect(video(el)).toBeNull();
    expect(el.shadowRoot!.querySelector("track")).toBeNull();
    expect(el.shadowRoot!.querySelector(".ambient-layer")).toBeNull();
    expect(el.shadowRoot!.querySelector(".loading")).toBeNull();
    expect(el.shadowRoot!.querySelector(".missing")).toBeNull();

    // Reopening mounts fresh video and re-runs load lifecycle cleanly.
    el.open = true;
    await el.updateComplete;
    expect(video(el)).toBeTruthy();
    expect(el.shadowRoot!.querySelector(".ambient")).toBeTruthy();
    video(el)!.dispatchEvent(new Event("loadedmetadata"));
    await el.updateComplete;
    expect(loadCount).toBe(2);

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });

  it("visits close button first on Tab and falls back to enabled nav or close button at gallery boundaries", async () => {
    const el = await fixture<LustrousVideoLightbox>(
      `<lustrous-video-lightbox heading="Clip gallery" autoplay="false" poster="${POSTER}" src="about:blank#clip1"></lustrous-video-lightbox>`,
    );
    el.navigation = {
      previousLabel: "Previous video",
      nextLabel: "Next video",
      onPrevious: () => {
        el.navigation = { previousLabel: "Previous video", nextLabel: "Next video", onNext: () => {} };
      },
      onNext: () => {},
    };
    el.open = true;
    await el.updateComplete;

    const popup = el.shadowRoot!.querySelector<HTMLElement>(".popup")!;
    const back = el.shadowRoot!.querySelector<HTMLElement>("lustrous-icon-button.back")!;
    const prevBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=previous-button]")!;
    const nextBtn = el.shadowRoot!.querySelector<HTMLElement & { disabled: boolean }>("[part=next-button]")!;

    expect(popup.firstElementChild).toBe(back);
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(back);

    prevBtn.focus();
    expect(el.shadowRoot!.activeElement).toBe(prevBtn);
    prevBtn.shadowRoot!.querySelector("button")!.click();
    await el.updateComplete;
    await expect.poll(() => el.shadowRoot!.activeElement).toBe(nextBtn);

    el.navigation = { previousLabel: "Previous video", nextLabel: "Next video" };
    await el.updateComplete;
    await expect.poll(() => el.shadowRoot!.activeElement).toBe(back);

    el.open = false;
    await el.updateComplete;
    await expect.poll(() => dlg(el).open).toBe(false);
  });
});
