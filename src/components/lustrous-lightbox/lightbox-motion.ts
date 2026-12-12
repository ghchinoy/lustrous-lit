import { prefersReducedMotion } from "../../internal/motion.js";

/** Viewport-relative bounding rect of the element that opened a lightbox. */
export interface LightboxOriginRect {
  readonly height: number;
  readonly left: number;
  readonly top: number;
  readonly width: number;
}
export type LustrousLightboxOriginRect = LightboxOriginRect;

/** Computed FLIP translate + uniform scale transform mapping the fullscreen stage back onto the origin rect. */
export interface LightboxContainerTransform {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly scale: number;
  readonly transform: string;
}

/** Duration and easing aligned with container-transform motion tokens. */
export const LIGHTBOX_ENTER_DURATION_MS = 400;
export const LIGHTBOX_EXIT_DURATION_MS = 250;
export const LIGHTBOX_ENTER_EASING = "cubic-bezier(0.35, 0, 0, 1)";
export const LIGHTBOX_EXIT_EASING = "cubic-bezier(0.2, 0, 0, 1)";

const MIN_TRANSFORM_SCALE = 0.08;

function roundCssNumber(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Captures the viewport-relative bounds of the thumbnail element that triggered
 * a lightbox, returning `null` during SSR, when missing, or when its area is zero.
 */
export function captureLightboxOriginRect(element: HTMLElement | null): LightboxOriginRect | null {
  if (!element || typeof window === "undefined") {
    return null;
  }
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

/**
 * Computes the FLIP translate + uniform scale transform mapping the fullscreen
 * stage rect back onto `originRect` without aspect-ratio distortion.
 */
export function computeLightboxContainerTransform(
  originRect: LightboxOriginRect,
  destRect: DOMRectReadOnly,
): LightboxContainerTransform | null {
  if (
    originRect.width <= 0 ||
    originRect.height <= 0 ||
    destRect.width <= 0 ||
    destRect.height <= 0
  ) {
    return null;
  }
  const originCenterX = originRect.left + originRect.width / 2;
  const originCenterY = originRect.top + originRect.height / 2;
  const destCenterX = destRect.left + destRect.width / 2;
  const destCenterY = destRect.top + destRect.height / 2;
  const deltaX = roundCssNumber(originCenterX - destCenterX);
  const deltaY = roundCssNumber(originCenterY - destCenterY);
  const rawScale = Math.min(originRect.width / destRect.width, originRect.height / destRect.height);
  const scale = roundCssNumber(Math.max(MIN_TRANSFORM_SCALE, Math.min(1, rawScale)));

  return {
    deltaX,
    deltaY,
    scale,
    transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(${scale})`,
  };
}

/**
 * Plays the FLIP container-transform entrance from `originRect` into the stage element.
 * Returns `null` under reduced motion, when Web Animations API is absent, or for invalid rects.
 */
export function playLightboxEnterTransform(
  stageElement: HTMLElement | null,
  originRect: LightboxOriginRect | null,
): Animation | null {
  if (!stageElement || !originRect || prefersReducedMotion()) {
    return null;
  }
  if (typeof stageElement.animate !== "function") {
    return null;
  }
  const destRect = stageElement.getBoundingClientRect();
  const delta = computeLightboxContainerTransform(originRect, destRect);
  if (!delta) {
    return null;
  }

  return stageElement.animate(
    [
      { transform: delta.transform, opacity: 0.85 },
      { transform: "translate3d(0px, 0px, 0) scale(1)", opacity: 1 },
    ],
    {
      duration: LIGHTBOX_ENTER_DURATION_MS,
      easing: LIGHTBOX_ENTER_EASING,
      fill: "backwards",
    },
  );
}

/**
 * Plays the reverse FLIP container-transform exit from the stage element back to `originRect`.
 * Transform-only because the enclosing `.popup` fades opacity, preventing a closing flash.
 */
export function playLightboxExitTransform(
  stageElement: HTMLElement | null,
  originRect: LightboxOriginRect | null,
  fromTransform?: string | null,
): Animation | null {
  if (!stageElement || !originRect || prefersReducedMotion()) {
    return null;
  }
  if (typeof stageElement.animate !== "function") {
    return null;
  }
  const destRect = stageElement.getBoundingClientRect();
  const delta = computeLightboxContainerTransform(originRect, destRect);
  if (!delta) {
    return null;
  }

  const startTransform =
    fromTransform && fromTransform !== "none" ? fromTransform : "translate3d(0px, 0px, 0) scale(1)";

  return stageElement.animate(
    [
      { transform: startTransform },
      { transform: delta.transform },
    ],
    {
      duration: LIGHTBOX_EXIT_DURATION_MS,
      easing: LIGHTBOX_EXIT_EASING,
      fill: "forwards",
    },
  );
}
