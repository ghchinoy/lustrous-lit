import { describe, expect, it } from "vitest";
import { autoPosition, computePosition } from "./floating.js";

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

describe("floating positioning", () => {
  it("places below by default and flips to top when near bottom viewport edge", () => {
    const vp = { width: 800, height: 600 };
    const normal = computePosition(rect(100, 100, 80, 36), { width: 200, height: 120 }, vp, false, {
      side: "bottom",
      align: "start",
    });
    expect(normal.side).toBe("bottom");
    expect(normal.x).toBe(100);
    expect(normal.y).toBe(142);

    const flipped = computePosition(rect(100, 520, 80, 36), { width: 200, height: 120 }, vp, false, {
      side: "bottom",
      align: "start",
    });
    expect(flipped.side).toBe("top");
  });

  it("resolves inline-start and inline-end logically in LTR and RTL", () => {
    const vp = { width: 800, height: 600 };
    const ltrEnd = computePosition(rect(300, 200, 60, 36), { width: 120, height: 40 }, vp, false, { side: "inline-end" });
    const rtlEnd = computePosition(rect(300, 200, 60, 36), { width: 120, height: 40 }, vp, true, { side: "inline-end" });
    expect(ltrEnd.side).toBe("right");
    expect(rtlEnd.side).toBe("left");
  });

  it("supports collisionAvoidance presets and per-axis side/align overrides", () => {
    const vp = { width: 800, height: 600 };

    // "none" disables both flipping and viewport clamping on both axes.
    const noAvoid = computePosition(rect(740, 520, 80, 36), { width: 200, height: 120 }, vp, false, {
      side: "bottom",
      align: "start",
      collisionAvoidance: "none",
    });
    expect(noAvoid.side).toBe("bottom");
    expect(noAvoid.x).toBe(740);
    expect(noAvoid.y).toBe(562);

    // { side: "shift", align: "shift" } keeps requested side without flipping, but clamps both axes.
    const shiftOnly = computePosition(rect(740, 520, 80, 36), { width: 200, height: 120 }, vp, false, {
      side: "bottom",
      align: "start",
      collisionAvoidance: { side: "shift", align: "shift" },
    });
    expect(shiftOnly.side).toBe("bottom");
    expect(shiftOnly.x).toBe(592);
    expect(shiftOnly.y).toBe(472);

    // { side: "flip", align: "none" } flips on the main axis while leaving the alignment axis unclamped.
    const flipUnclampedAlign = computePosition(rect(740, 520, 80, 36), { width: 200, height: 120 }, vp, false, {
      side: "bottom",
      align: "start",
      collisionAvoidance: { side: "flip", align: "none" },
    });
    expect(flipUnclampedAlign.side).toBe("top");
    expect(flipUnclampedAlign.x).toBe(740);

    // Horizontal main axis maps side avoidance to X and align avoidance to Y.
    const horiz = computePosition(rect(740, 550, 40, 36), { width: 200, height: 120 }, vp, false, {
      side: "right",
      align: "start",
      collisionAvoidance: { side: "none", align: "shift" },
    });
    expect(horiz.side).toBe("right");
    expect(horiz.x).toBe(786);
    expect(horiz.y).toBe(472);
  });

  it("respects collisionAvoidance: 'none' in autoPosition without flipping data-side", () => {
    const anchor = document.createElement("button");
    const floating = document.createElement("div");
    anchor.style.position = "fixed";
    anchor.style.left = "100px";
    anchor.style.bottom = "8px";
    anchor.style.width = "80px";
    anchor.style.height = "36px";
    floating.style.position = "fixed";
    floating.style.width = "160px";
    floating.style.height = "120px";
    document.body.append(anchor, floating);
    try {
      const cleanup = autoPosition(anchor, floating, () => ({
        side: "bottom",
        align: "start",
        collisionAvoidance: "none",
      }));
      expect(floating.dataset.side).toBe("bottom");
      cleanup();
    } finally {
      anchor.remove();
      floating.remove();
    }
  });

  it("ignores unrelated sibling scroll events and batches ancestor scroll updates per animation frame", async () => {
    const ancestor = document.createElement("div");
    const sibling = document.createElement("div");
    const anchor = document.createElement("button");
    const floating = document.createElement("div");
    anchor.style.position = "fixed";
    anchor.style.left = "100px";
    anchor.style.top = "100px";
    anchor.style.width = "80px";
    anchor.style.height = "36px";
    floating.style.position = "fixed";
    floating.style.width = "160px";
    floating.style.height = "120px";
    ancestor.append(anchor);
    document.body.append(ancestor, sibling, floating);
    let placedCount = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    try {
      const cleanup = autoPosition(
        anchor,
        floating,
        () => ({ side: "bottom", align: "start" }),
        (p) => {
          placedCount++;
          lastWidth = p.width;
          lastHeight = p.height;
        },
      );
      expect(placedCount).toBe(1);
      expect(lastWidth).toBe(160);
      expect(lastHeight).toBe(120);

      // Let initial ResizeObserver delivery settle before measuring scroll-triggered placements
      await new Promise((r) => setTimeout(r, 50));
      const baseline = placedCount;

      // Unrelated sibling scroll should not schedule placement
      sibling.dispatchEvent(new Event("scroll"));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      expect(placedCount).toBe(baseline);

      // Multiple ancestor scrolls in one frame should coalesce into a single placement pass
      ancestor.dispatchEvent(new Event("scroll"));
      ancestor.dispatchEvent(new Event("scroll"));
      ancestor.dispatchEvent(new Event("scroll"));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      expect(placedCount).toBe(baseline + 1);

      // Cleanup cancels pending frame callbacks
      ancestor.dispatchEvent(new Event("scroll"));
      cleanup();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      expect(placedCount).toBe(baseline + 1);
    } finally {
      ancestor.remove();
      sibling.remove();
      floating.remove();
    }
  });
});
