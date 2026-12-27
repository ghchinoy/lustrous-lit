import { css, html, isServer, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
  countProseWords,
  type EstimatedDirection,
  estimateDirectionFromWordCounts,
  estimateProseDirection,
  findLastSafeIsolationBoundary,
  findLastSafeWordBoundary,
  findTechnicalLtrRanges,
  getDocumentDirection,
  hasStrongLtrText,
  hasStrongRtlText,
  type ProseWordCounts,
  renderIsolatedTechnicalTokens,
  resolveDirection,
  resolveLanguageDirection,
  type TextDirection,
  type TextRange,
} from "../../internal/bidi.js";
import { LustrousElement } from "../../theme/lustrous-element.js";
import { lustrousBase } from "../../theme/theme.js";
import { LustrousText } from "../lustrous-text/lustrous-text.js";

export {
  countProseWords,
  type EstimatedDirection,
  estimateDirectionFromWordCounts,
  estimateProseDirection,
  findTechnicalLtrRanges,
  getDocumentDirection,
  hasStrongLtrText,
  hasStrongRtlText,
  type ProseWordCounts,
  renderIsolatedTechnicalTokens,
  resolveDirection,
  resolveLanguageDirection,
  type TextDirection,
  type TextRange,
};

const stampedDirElements = new WeakSet<Element>();
const stampedAlignElements = new WeakSet<HTMLElement>();
const currentParentScope = new WeakMap<Element, LustrousProseDirectionScope | null>();
let scopeStampingTarget: Element | null = null;

const PROSE_DIRECTION_RESET_ATTR = "data-lustrous-prose-direction-reset";

function flatParent(node: Node): Node | null {
  if (node instanceof Element && node.assignedSlot) {
    return node.assignedSlot;
  }
  if (node instanceof ShadowRoot) {
    return node.host;
  }
  return node.parentNode;
}

function findParentScope(node: Node): LustrousProseDirectionScope | null {
  let curr: Node | null = flatParent(node);
  while (curr) {
    if (curr instanceof Element && curr.hasAttribute(PROSE_DIRECTION_RESET_ATTR)) {
      return null;
    }
    if (curr instanceof HTMLElement && curr.tagName === "LUSTROUS-PROSE-DIRECTION-SCOPE") {
      return curr as LustrousProseDirectionScope;
    }
    curr = flatParent(curr);
  }
  return null;
}

import type { ProseScopeParticipant } from "../../internal/prose-scope.js";
export { reconnectProseScopes } from "../../internal/prose-scope.js";

/**
 * `<lustrous-prose-direction-scope>` — Aggregates descendant `<lustrous-prose-text>` word counts
 * bottom-up and stamps the resolved `dir` (`"ltr"` or `"rtl"`) onto its container child for
 * multilingual lists, tables, and editorial layouts.
 *
 * ```html
 * <lustrous-prose-direction-scope align-start>
 *   <ul>
 *     <li><lustrous-prose-text block>פיתוח ב-C++ ושימוש ב-foo() במערכות הפצה.</lustrous-prose-text></li>
 *     <li><lustrous-prose-text block>PostgreSQL 17</lustrous-prose-text></li>
 *   </ul>
 * </lustrous-prose-direction-scope>
 * ```
 *
 * @slot - Single container element (e.g. `<ul>`, `<table>`, `<lustrous-box>`) receiving `dir`.
 */
@customElement("lustrous-prose-direction-scope")
export class LustrousProseDirectionScope extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: contents;
      }
    `,
  ];

  /**
   * Keeps descendant prose blocks aligned to the horizontal start edge of marker- or
   * column-aligned containers (lists, tables, timelines) even when an individual item
   * resolves the opposite `dir`.
   */
  @property({ type: Boolean, reflect: true, attribute: "align-start" }) alignStart = false;

  /**
   * Aligns composite inline-paragraph scopes inside an `align-start` container with
   * the enclosing list or table scope when their resolved directions differ.
   */
  @property({ type: Boolean, reflect: true, attribute: "align-with-parent" }) alignWithParent = false;

  /**
   * Fallback direction before any strong prose words are reported.
   * Defaults to the nearest ancestor `<lustrous-prose-direction-scope>` and then `<html dir>`.
   */
  @property({ reflect: true, attribute: "fallback-dir" }) fallbackDir?: TextDirection;

  private rtlTotal = 0;
  private ltrTotal = 0;
  private parentScope: LustrousProseDirectionScope | null = null;
  private parentContributedRtl = 0;
  private parentContributedLtr = 0;
  private parentUnsubscribe?: () => void;
  private readonly subscribers = new Set<() => void>();
  private lastNotifiedEffectiveDir?: TextDirection;
  private lastNotifiedAlignedDir?: TextDirection | null;
  private readonly arrivedWithShadowRoot = Boolean(this.shadowRoot);
  hasConnected = false;

  /** Estimated direction from aggregated descendant prose words (`"ltr" | "rtl" | "neutral"`). */
  get estimatedDir(): EstimatedDirection {
    return estimateDirectionFromWordCounts(this.rtlTotal, this.ltrTotal);
  }

  /** Effective fallback direction from `fallback-dir`, ancestor scope, or `<html dir>`. */
  get effectiveFallback(): TextDirection {
    if (this.fallbackDir === "ltr" || this.fallbackDir === "rtl") {
      return this.fallbackDir;
    }
    return this.parentScope?.effectiveDir ?? getDocumentDirection();
  }

  /** Concrete resolved direction (`"ltr" | "rtl"`). */
  get resolvedDir(): TextDirection {
    return resolveDirection(this.estimatedDir, this.effectiveFallback);
  }

  /** Effective direction taking into account an explicit `dir` on the container child. */
  get effectiveDir(): TextDirection {
    const explicit = this.getExplicitChildDir();
    return explicit ?? this.resolvedDir;
  }

  /**
   * Alignment direction exposed to descendants when `align-start` is enabled and
   * direction is non-neutral (or explicitly set on the container child).
   */
  get childAlignedDir(): TextDirection | null {
    const explicit = this.getExplicitChildDir();
    if (this.alignStart && (explicit !== undefined || this.estimatedDir !== "neutral")) {
      return this.effectiveDir;
    }
    return null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.hasConnected = true;
    this.connectParentScope();
    // Render the bare <slot> immediately during CSR so slotted descendants (e.g. a
    // modal dialog's autofocused heading) are in the flat tree and focusable on first open.
    if (!isServer && !this.hasUpdated && !this.arrivedWithShadowRoot && !this.hasAttribute("defer-hydration")) {
      this.performUpdate();
    }
    // Reconnect only already-connected descendants whose resolved parentScope changed.
    for (const el of this.querySelectorAll("lustrous-prose-direction-scope, lustrous-prose-text")) {
      const candidate = el as ProseScopeParticipant;
      if (
        el !== this &&
        candidate.hasConnected &&
        typeof candidate.reconnectScope === "function" &&
        findParentScope(el) !== (currentParentScope.get(el) ?? null)
      ) {
        candidate.reconnectScope();
      }
    }
    this.syncDirection();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.hasConnected = false;
    this.detachFromParentScope();
  }

  /** Called by ancestor scopes when upgraded after descendants. */
  reconnectScope(): void {
    if (!this.isConnected) return;
    if (this.connectParentScope()) {
      this.syncDirection();
    }
  }

  private detachFromParentScope(): void {
    const oldParent = this.parentScope;
    const deltaRtl = -this.parentContributedRtl;
    const deltaLtr = -this.parentContributedLtr;
    this.parentContributedRtl = 0;
    this.parentContributedLtr = 0;
    this.parentUnsubscribe?.();
    this.parentUnsubscribe = undefined;
    this.parentScope = null;
    currentParentScope.delete(this);
    if (oldParent && (deltaRtl !== 0 || deltaLtr !== 0)) {
      oldParent.applyDelta(deltaRtl, deltaLtr);
    }
  }

  private connectParentScope(): boolean {
    const nextParent = findParentScope(this);
    if (nextParent === this.parentScope) {
      return false;
    }
    this.detachFromParentScope();
    this.parentScope = nextParent;
    currentParentScope.set(this, nextParent);
    if (this.parentScope) {
      this.parentUnsubscribe = this.parentScope.subscribe(() => {
        this.syncDirection();
      });
      if (this.isConnected && (this.rtlTotal > 0 || this.ltrTotal > 0)) {
        this.parentContributedRtl = this.rtlTotal;
        this.parentContributedLtr = this.ltrTotal;
        this.parentScope.applyDelta(this.rtlTotal, this.ltrTotal);
      }
    }
    return true;
  }

  /** @internal Applies a single in-place word-count delta and syncs direction once. */
  applyDelta(deltaRtl: number, deltaLtr: number): void {
    if (deltaRtl === 0 && deltaLtr === 0) return;
    const prevRtl = this.rtlTotal;
    const prevLtr = this.ltrTotal;
    this.rtlTotal = Math.max(0, this.rtlTotal + deltaRtl);
    this.ltrTotal = Math.max(0, this.ltrTotal + deltaLtr);
    const actualDeltaRtl = this.rtlTotal - prevRtl;
    const actualDeltaLtr = this.ltrTotal - prevLtr;
    if (this.isConnected && this.parentScope && (actualDeltaRtl !== 0 || actualDeltaLtr !== 0)) {
      this.parentContributedRtl += actualDeltaRtl;
      this.parentContributedLtr += actualDeltaLtr;
      this.parentScope.applyDelta(actualDeltaRtl, actualDeltaLtr);
    }
    this.syncDirection();
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  registerSample(rtlWords: number, ltrWords: number): () => void {
    if (rtlWords === 0 && ltrWords === 0) {
      return () => {};
    }
    this.applyDelta(rtlWords, ltrWords);

    let active = true;
    return () => {
      if (!active) return;
      active = false;
      this.applyDelta(-rtlWords, -ltrWords);
    };
  }

  private getTargetChild(): HTMLElement | null {
    if (typeof this.firstElementChild === "undefined") return null;
    return this.firstElementChild as HTMLElement | null;
  }

  private getExplicitChildDir(): TextDirection | undefined {
    const child = this.getTargetChild();
    if (!child) return undefined;
    if (child.hasAttribute("dir") && !stampedDirElements.has(child)) {
      const d = child.getAttribute("dir");
      if (d === "ltr" || d === "rtl") return d;
    }
    return undefined;
  }

  private hasExplicitChildTextAlign(child: HTMLElement): boolean {
    if (child.hasAttribute("text-align")) return true;
    if (child.style.textAlign && !stampedAlignElements.has(child)) return true;
    return false;
  }

  private applyToTarget(): void {
    if (!this.isConnected) return;
    const resolved = this.resolvedDir;
    const effective = this.effectiveDir;

    if (this.getAttribute("dir") !== effective) {
      this.setAttribute("dir", effective);
    }

    const child = this.getTargetChild();
    if (!child) return;

    const explicitDir = this.getExplicitChildDir();
    if (explicitDir === undefined) {
      stampedDirElements.add(child);
      if (child.getAttribute("dir") !== resolved) {
        scopeStampingTarget = child;
        try {
          child.setAttribute("dir", resolved);
        } finally {
          scopeStampingTarget = null;
        }
      }
    }

    const parentAlignedDir = this.parentScope?.childAlignedDir ?? null;
    const shouldFlipTextAlign =
      this.alignWithParent &&
      !this.hasExplicitChildTextAlign(child) &&
      parentAlignedDir !== null &&
      parentAlignedDir !== effective;

    if (shouldFlipTextAlign) {
      stampedAlignElements.add(child);
      child.style.textAlign = "end";
    } else if (stampedAlignElements.has(child)) {
      child.style.removeProperty("text-align");
      stampedAlignElements.delete(child);
    }
  }

  private syncDirection(): void {
    this.applyToTarget();
    const nextEffective = this.effectiveDir;
    const nextAligned = this.childAlignedDir;
    if (nextEffective !== this.lastNotifiedEffectiveDir || nextAligned !== this.lastNotifiedAlignedDir) {
      this.lastNotifiedEffectiveDir = nextEffective;
      this.lastNotifiedAlignedDir = nextAligned;
      for (const sub of this.subscribers) {
        sub();
      }
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncDirection();
  }

  private onSlotChange = () => {
    this.syncDirection();
  };

  protected override render() {
    return html`<slot @slotchange=${this.onSlotChange}></slot>`;
  }
}

/**
 * `<lustrous-prose-text>` — Bidirectional prose typography for multilingual content.
 *
 * Extends `<lustrous-text>` with word-ratio base direction estimation (`estimateProseDirection`),
 * technical LTR token isolation (`<bdi dir="ltr">` around tokens with boundary symbols such as
 * `C++`, `foo()`, `<Outlet />`, `/usr/local`, `$HOME`, `3-D`), and bottom-up word-count
 * reporting to enclosing `<lustrous-prose-direction-scope>` containers.
 *
 * @slot - Multilingual prose text content.
 * @csspart bdi - Inline `<bdi>` wrapper rendered when `inline-isolate`, `wrap="truncate"`, or `wrap="nowrap"` is active.
 */
@customElement("lustrous-prose-text")
export class LustrousProseText extends LustrousText {
  static override styles = [
    ...LustrousText.styles,
    css`
      :host([data-align-end]:not([text-align])) {
        text-align: end;
      }
      bdi {
        display: inline;
      }
      slot[hidden] {
        display: none !important;
      }
    `,
  ];

  /**
   * Optional BCP-47 language tag (e.g. `"he"`, `"ar-EG"`) used to disambiguate
   * neutral or matching-script strings.
   */
  @property({ reflect: true }) language?: string;

  /**
   * Fallback direction when the text has zero strong RTL or LTR prose words.
   * Defaults to the nearest `<lustrous-prose-direction-scope>` and then `<html dir>`.
   */
  @property({ reflect: true, attribute: "fallback-dir" }) fallbackDir?: TextDirection;

  /**
   * Wraps content in `<bdi dir={resolvedDir}>` inside the element instead of setting
   * `dir` on the host so surrounding UI chrome alignment and CSS ellipsis stay anchored
   * to the host container.
   *
   * Defaults to `true` when `wrap="truncate"` or `wrap="nowrap"`, and `false` otherwise.
   */
  @property({ type: Boolean, reflect: true, attribute: "inline-isolate" }) inlineIsolate?: boolean;

  @state() private slottedText = "";
  @state() private hasElementChildren = false;
  @state() private scopeTick = 0;

  private explicitDir?: TextDirection;
  private selfStampedDir = false;
  hasConnected = false;
  private parentScope: LustrousProseDirectionScope | null = null;
  private registeredScope: LustrousProseDirectionScope | null = null;
  private unsubscribeScope?: () => void;
  private lastRegisteredRtl = 0;
  private lastRegisteredLtr = 0;
  private cachedWordCountsText?: string;
  private cachedWordCounts?: ProseWordCounts;
  private wordCountCommittedEnd = 0;
  private wordCountCommittedRtl = 0;
  private wordCountCommittedLtr = 0;
  private cachedIsolatedText?: string;
  private cachedIsolatedDir?: TextDirection;
  private cachedIsolatedTokens?: ReturnType<typeof renderIsolatedTechnicalTokens>;
  private isolatedCommittedEnd = 0;
  private isolatedCommittedParts: Array<string | import("lit").TemplateResult> | null = null;
  private lightDomReadScheduled = false;
  private observer?: MutationObserver;

  private appendIsolatedParts(
    prefix: Array<string | import("lit").TemplateResult> | null,
    prefixText: string,
    addition: ReturnType<typeof renderIsolatedTechnicalTokens>,
  ): Array<string | import("lit").TemplateResult> | null {
    if (typeof addition === "string") {
      if (!addition) return prefix;
      if (!prefix) return null;
      const out = prefix.slice();
      if (out.length > 0 && typeof out[out.length - 1] === "string") {
        out[out.length - 1] = `${out[out.length - 1] as string}${addition}`;
      } else {
        out.push(addition);
      }
      return out;
    }
    if (!Array.isArray(addition)) return prefix;
    const out: Array<string | import("lit").TemplateResult> = prefix
      ? prefix.slice()
      : prefixText
        ? [prefixText]
        : [];
    for (const part of addition) {
      if (typeof part === "string" && out.length > 0 && typeof out[out.length - 1] === "string") {
        out[out.length - 1] = `${out[out.length - 1] as string}${part}`;
      } else {
        out.push(part);
      }
    }
    return out;
  }

  private getIsolatedTokens(text: string, dir: TextDirection): ReturnType<typeof renderIsolatedTechnicalTokens> {
    if (this.cachedIsolatedText === text && this.cachedIsolatedDir === dir) {
      return this.cachedIsolatedTokens!;
    }
    if (dir !== "rtl" || !text) {
      const result = renderIsolatedTechnicalTokens(text, dir);
      this.cachedIsolatedText = text;
      this.cachedIsolatedDir = dir;
      this.cachedIsolatedTokens = result;
      this.isolatedCommittedEnd = 0;
      this.isolatedCommittedParts = null;
      return result;
    }

    const canAppend =
      this.cachedIsolatedDir === "rtl" &&
      this.cachedIsolatedText !== undefined &&
      text.length >= this.isolatedCommittedEnd &&
      text.startsWith(this.cachedIsolatedText);

    if (canAppend) {
      const uncommitted = text.slice(this.isolatedCommittedEnd);
      const relBoundary = findLastSafeIsolationBoundary(uncommitted);
      if (relBoundary > 0) {
        const newlyCommitted = uncommitted.slice(0, relBoundary);
        const committedResult = renderIsolatedTechnicalTokens(newlyCommitted, "rtl");
        this.isolatedCommittedParts = this.appendIsolatedParts(
          this.isolatedCommittedParts,
          text.slice(0, this.isolatedCommittedEnd),
          committedResult,
        );
        this.isolatedCommittedEnd += relBoundary;
      }
      const tail = text.slice(this.isolatedCommittedEnd);
      const tailResult = tail ? renderIsolatedTechnicalTokens(tail, "rtl") : "";
      const combined = this.appendIsolatedParts(
        this.isolatedCommittedParts,
        text.slice(0, this.isolatedCommittedEnd),
        tailResult,
      );
      const result: ReturnType<typeof renderIsolatedTechnicalTokens> = combined ?? text;
      this.cachedIsolatedText = text;
      this.cachedIsolatedDir = dir;
      this.cachedIsolatedTokens = result;
      return result;
    }

    const result = renderIsolatedTechnicalTokens(text, dir);
    this.cachedIsolatedText = text;
    this.cachedIsolatedDir = dir;
    this.cachedIsolatedTokens = result;
    if (findLastSafeIsolationBoundary(text) === text.length) {
      this.isolatedCommittedEnd = text.length;
      this.isolatedCommittedParts = Array.isArray(result) ? result : null;
    } else {
      this.isolatedCommittedEnd = 0;
      this.isolatedCommittedParts = null;
    }
    return result;
  }

  override attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    super.attributeChangedCallback(name, oldVal, newVal);
    if (name === "dir" && !this.selfStampedDir && scopeStampingTarget !== this) {
      stampedDirElements.delete(this);
      this.explicitDir = newVal === "ltr" || newVal === "rtl" ? newVal : undefined;
      this.requestUpdate();
    }
  }

  override connectedCallback(): void {
    if (this.hasAttribute("dir") && !this.selfStampedDir && !stampedDirElements.has(this)) {
      const d = this.getAttribute("dir");
      if (d === "ltr" || d === "rtl") {
        this.explicitDir = d;
      }
    }
    super.connectedCallback();
    this.hasConnected = true;
    this.connectScope();
    this.readLightDom();
    if (typeof MutationObserver !== "undefined") {
      this.observer = new MutationObserver(() => {
        this.scheduleLightDomRead();
      });
      this.observer.observe(this, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.hasConnected = false;
    this.lightDomReadScheduled = false;
    this.observer?.disconnect();
    this.observer = undefined;
    this.clearRegisteredScope();
    this.unsubscribeScope?.();
    this.unsubscribeScope = undefined;
    this.parentScope = null;
    currentParentScope.delete(this);
  }

  private clearRegisteredScope(): void {
    if (this.registeredScope && (this.lastRegisteredRtl !== 0 || this.lastRegisteredLtr !== 0)) {
      this.registeredScope.applyDelta(-this.lastRegisteredRtl, -this.lastRegisteredLtr);
    }
    this.registeredScope = null;
    this.lastRegisteredRtl = 0;
    this.lastRegisteredLtr = 0;
  }

  private scheduleLightDomRead(): void {
    if (this.lightDomReadScheduled) return;
    this.lightDomReadScheduled = true;
    queueMicrotask(() => {
      this.lightDomReadScheduled = false;
      if (!this.isConnected) return;
      this.readLightDom();
    });
  }

  /** Called by ancestor scopes or overlay slots when flat-tree ancestry changes. */
  reconnectScope(): void {
    if (!this.isConnected) return;
    if (!this.connectScope()) return;
    this.updateScopeRegistration(true);
    this.syncHostAttributes();
    this.requestUpdate();
  }

  private connectScope(): boolean {
    const nextScope = findParentScope(this);
    if (nextScope === this.parentScope) return false;
    this.clearRegisteredScope();
    this.unsubscribeScope?.();
    this.unsubscribeScope = undefined;
    this.parentScope = nextScope;
    currentParentScope.set(this, nextScope);
    if (this.parentScope) {
      this.unsubscribeScope = this.parentScope.subscribe(() => {
        this.scopeTick += 1;
        this.syncHostAttributes();
      });
    }
    return true;
  }

  private getCachedWordCounts(): ProseWordCounts {
    const text = this.slottedText;
    if (this.cachedWordCounts !== undefined && this.cachedWordCountsText === text) {
      return this.cachedWordCounts;
    }

    if (
      this.cachedWordCountsText !== undefined &&
      text.length >= this.wordCountCommittedEnd &&
      text.startsWith(this.cachedWordCountsText)
    ) {
      const uncommitted = text.slice(this.wordCountCommittedEnd);
      const relBoundary = findLastSafeWordBoundary(uncommitted);
      if (relBoundary > 0) {
        const committed = countProseWords(uncommitted.slice(0, relBoundary));
        this.wordCountCommittedRtl += committed.rtlWords;
        this.wordCountCommittedLtr += committed.ltrWords;
        this.wordCountCommittedEnd += relBoundary;
      }
      const tail = text.slice(this.wordCountCommittedEnd);
      const tailCounts = tail ? countProseWords(tail) : { rtlWords: 0, ltrWords: 0 };
      const total: ProseWordCounts = {
        rtlWords: this.wordCountCommittedRtl + tailCounts.rtlWords,
        ltrWords: this.wordCountCommittedLtr + tailCounts.ltrWords,
      };
      this.cachedWordCountsText = text;
      this.cachedWordCounts = total;
      return total;
    }

    const counts = countProseWords(text);
    this.cachedWordCountsText = text;
    this.cachedWordCounts = counts;
    if (findLastSafeWordBoundary(text) === text.length) {
      this.wordCountCommittedEnd = text.length;
      this.wordCountCommittedRtl = counts.rtlWords;
      this.wordCountCommittedLtr = counts.ltrWords;
    } else {
      this.wordCountCommittedEnd = 0;
      this.wordCountCommittedRtl = 0;
      this.wordCountCommittedLtr = 0;
    }
    return counts;
  }

  private readLightDom(): void {
    if (typeof this.childNodes === "undefined") return;
    const text = this.textContent ?? "";
    const hasElements = this.firstElementChild !== null;
    const textChanged = text !== this.slottedText;
    this.slottedText = text;
    this.hasElementChildren = hasElements;
    if (textChanged || this.registeredScope !== this.parentScope) {
      this.updateScopeRegistration(false);
    }
    this.syncHostAttributes();
  }

  private updateScopeRegistration(force: boolean): void {
    const { rtlWords, ltrWords } = this.getCachedWordCounts();
    if (this.registeredScope !== this.parentScope) {
      this.clearRegisteredScope();
      this.registeredScope = this.parentScope;
      this.lastRegisteredRtl = rtlWords;
      this.lastRegisteredLtr = ltrWords;
      if (this.parentScope && (rtlWords > 0 || ltrWords > 0)) {
        this.parentScope.applyDelta(rtlWords, ltrWords);
      }
      return;
    }
    const deltaRtl = rtlWords - this.lastRegisteredRtl;
    const deltaLtr = ltrWords - this.lastRegisteredLtr;
    if (!force && deltaRtl === 0 && deltaLtr === 0) return;
    this.lastRegisteredRtl = rtlWords;
    this.lastRegisteredLtr = ltrWords;
    if (this.parentScope && (deltaRtl !== 0 || deltaLtr !== 0)) {
      this.parentScope.applyDelta(deltaRtl, deltaLtr);
    }
  }

  /** Effective fallback direction from `fallback-dir`, enclosing scope, or `<html dir>`. */
  get effectiveFallback(): TextDirection {
    if (this.fallbackDir === "ltr" || this.fallbackDir === "rtl") {
      return this.fallbackDir;
    }
    return this.parentScope?.effectiveDir ?? getDocumentDirection();
  }

  /** Resolved direction (`"ltr" | "rtl"`) for this prose element. */
  get resolvedDir(): TextDirection {
    if (this.explicitDir) {
      return this.explicitDir;
    }
    const fallback = this.effectiveFallback;
    const { rtlWords, ltrWords } = this.getCachedWordCounts();
    const estimated = estimateDirectionFromWordCounts(rtlWords, ltrWords);
    if (this.language) {
      return resolveLanguageDirection(this.language, this.slottedText, fallback, estimated);
    }
    return resolveDirection(estimated, fallback);
  }

  /** Whether content is wrapped in an inline `<bdi>` instead of setting `dir` on the host. */
  get shouldInlineIsolate(): boolean {
    if (typeof this.inlineIsolate === "boolean") {
      return this.inlineIsolate;
    }
    return this.wrap === "truncate" || this.wrap === "nowrap";
  }

  private syncHostAttributes(): void {
    if (!this.isConnected) return;
    const inlineIsolate = this.shouldInlineIsolate;
    const resolved = this.resolvedDir;

    if (inlineIsolate) {
      if (this.hasAttribute("dir")) {
        this.selfStampedDir = true;
        this.removeAttribute("dir");
        stampedDirElements.delete(this);
        this.selfStampedDir = false;
      }
    } else if (this.getAttribute("dir") !== resolved) {
      this.selfStampedDir = true;
      stampedDirElements.add(this);
      this.setAttribute("dir", resolved);
      this.selfStampedDir = false;
    }

    const alignedDir = this.parentScope?.childAlignedDir ?? null;
    const shouldAlignEnd =
      !inlineIsolate &&
      this.textAlign === undefined &&
      alignedDir !== null &&
      alignedDir !== resolved;

    if (shouldAlignEnd) {
      if (!this.hasAttribute("data-align-end")) {
        this.setAttribute("data-align-end", "");
      }
    } else if (this.hasAttribute("data-align-end")) {
      this.removeAttribute("data-align-end");
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    void this.scopeTick;
    this.syncHostAttributes();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncHostAttributes();
  }

  private onSlotChange = () => {
    this.scheduleLightDomRead();
  };

  protected override render() {
    const resolved = this.resolvedDir;
    const inlineIsolate = this.shouldInlineIsolate;
    const isolated =
      !this.hasElementChildren && resolved === "rtl" && this.slottedText.length > 0
        ? this.getIsolatedTokens(this.slottedText, resolved)
        : undefined;
    const canIsolateTokensInShadow = Array.isArray(isolated);

    const innerContent = canIsolateTokensInShadow
      ? html`${isolated}<slot hidden @slotchange=${this.onSlotChange}></slot>`
      : html`<slot @slotchange=${this.onSlotChange}></slot>`;

    if (inlineIsolate) {
      return this.slottedText ? html`<bdi part="bdi" dir=${resolved}>${innerContent}</bdi>` : innerContent;
    }

    return innerContent;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "lustrous-prose-text": LustrousProseText;
    "lustrous-prose-direction-scope": LustrousProseDirectionScope;
  }
}
