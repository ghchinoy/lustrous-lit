import { css, html, isServer, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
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

type ProseScopeParticipant = Element & { hasConnected?: boolean; reconnectScope?: () => void };

function reconnectParticipant(el: Element): void {
  const candidate = el as ProseScopeParticipant;
  if (candidate.hasConnected && typeof candidate.reconnectScope === "function") {
    candidate.reconnectScope();
  }
}

/**
 * Re-binds `<lustrous-prose-direction-scope>` and `<lustrous-prose-text>` elements (and
 * any matching descendants) across the flat tree after slot distribution changes,
 * e.g. when entering an overlay boundary carrying `data-lustrous-prose-direction-reset`.
 */
export function reconnectProseScopes(nodes: Iterable<Element>): void {
  const seen = new Set<Element>();
  for (const node of nodes) {
    if (!seen.has(node)) {
      seen.add(node);
      if (node.tagName === "LUSTROUS-PROSE-DIRECTION-SCOPE" || node.tagName === "LUSTROUS-PROSE-TEXT") {
        reconnectParticipant(node);
      }
    }
    for (const desc of node.querySelectorAll("lustrous-prose-direction-scope, lustrous-prose-text")) {
      if (!seen.has(desc)) {
        seen.add(desc);
        reconnectParticipant(desc);
      }
    }
  }
}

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

  private applyDelta(deltaRtl: number, deltaLtr: number): void {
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
  private unregisterSample?: () => void;
  private unsubscribeScope?: () => void;
  private lastRegisteredRtl = 0;
  private lastRegisteredLtr = 0;
  private cachedWordCountsText?: string;
  private cachedWordCounts?: ProseWordCounts;
  private observer?: MutationObserver;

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
        this.readLightDom();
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
    this.observer?.disconnect();
    this.observer = undefined;
    this.unregisterSample?.();
    this.unregisterSample = undefined;
    this.lastRegisteredRtl = 0;
    this.lastRegisteredLtr = 0;
    this.unsubscribeScope?.();
    this.unsubscribeScope = undefined;
    this.parentScope = null;
    currentParentScope.delete(this);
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
    this.unregisterSample?.();
    this.unregisterSample = undefined;
    this.lastRegisteredRtl = 0;
    this.lastRegisteredLtr = 0;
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
    if (this.cachedWordCounts !== undefined && this.cachedWordCountsText === this.slottedText) {
      return this.cachedWordCounts;
    }
    const counts = countProseWords(this.slottedText);
    this.cachedWordCountsText = this.slottedText;
    this.cachedWordCounts = counts;
    return counts;
  }

  private readLightDom(): void {
    if (typeof this.childNodes === "undefined") return;
    const text = this.textContent ?? "";
    const hasElements = [...this.childNodes].some((n) => n.nodeType === 1);
    const textChanged = text !== this.slottedText;
    this.slottedText = text;
    this.hasElementChildren = hasElements;
    if (textChanged || !this.unregisterSample) {
      this.updateScopeRegistration(false);
    }
    this.syncHostAttributes();
  }

  private updateScopeRegistration(force: boolean): void {
    const { rtlWords, ltrWords } = this.getCachedWordCounts();
    if (
      !force &&
      rtlWords === this.lastRegisteredRtl &&
      ltrWords === this.lastRegisteredLtr &&
      (this.unregisterSample !== undefined || (rtlWords === 0 && ltrWords === 0))
    ) {
      return;
    }
    this.unregisterSample?.();
    this.unregisterSample = undefined;
    this.lastRegisteredRtl = rtlWords;
    this.lastRegisteredLtr = ltrWords;
    if (this.parentScope && (rtlWords > 0 || ltrWords > 0)) {
      this.unregisterSample = this.parentScope.registerSample(rtlWords, ltrWords);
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
    this.readLightDom();
  };

  protected override render() {
    const resolved = this.resolvedDir;
    const inlineIsolate = this.shouldInlineIsolate;
    const canIsolateTokensInShadow =
      !this.hasElementChildren &&
      resolved === "rtl" &&
      this.slottedText.length > 0 &&
      findTechnicalLtrRanges(this.slottedText).length > 0;

    const innerContent = canIsolateTokensInShadow
      ? html`${renderIsolatedTechnicalTokens(this.slottedText, resolved)}<slot hidden @slotchange=${this.onSlotChange}></slot>`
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
