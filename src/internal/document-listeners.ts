import type { ReactiveController, ReactiveControllerHost } from "lit";

export type DocumentListenerSpec<K extends keyof DocumentEventMap = keyof DocumentEventMap> = {
  readonly type: K;
  readonly listener: (event: DocumentEventMap[K]) => void;
  readonly options?: boolean | AddEventListenerOptions;
};

export type AnyDocumentListenerSpec = {
  [K in keyof DocumentEventMap]: DocumentListenerSpec<K>;
}[keyof DocumentEventMap];

export interface DocumentListenersOptions {
  /** Whether the document listeners are initially active when the host connects. @default false */
  readonly active?: boolean;
  /** Declarative list of `document` event listeners to attach while active and connected. */
  readonly listeners: readonly AnyDocumentListenerSpec[];
  /** Optional cleanup hook invoked when attached listeners are detached (on deactivation or disconnect). */
  readonly onDeactivate?: () => void;
}

/**
 * Shared internal Lit `ReactiveController` that attaches a declarative list of `document`
 * event listeners only while the host is connected and `active` is true, matching the
 * lifecycle pattern of `LustrousShortcutScopeController`.
 */
export class DocumentListenersController implements ReactiveController {
  private readonly host: ReactiveControllerHost & Partial<Node>;
  private readonly listeners: readonly AnyDocumentListenerSpec[];
  private readonly onDeactivate?: () => void;
  private _active: boolean;
  private connected = false;
  private attached = false;
  private attachedDocument?: Document;

  constructor(host: ReactiveControllerHost & Partial<Node>, options: DocumentListenersOptions) {
    this.host = host;
    this._active = options.active ?? false;
    this.listeners = options.listeners;
    this.onDeactivate = options.onDeactivate;
    host.addController(this);
  }

  get active(): boolean {
    return this._active;
  }

  setActive(active: boolean): void {
    if (this._active === active) return;
    this._active = active;
    this.sync();
  }

  hostConnected(): void {
    this.connected = true;
    this.sync();
  }

  hostDisconnected(): void {
    this.connected = false;
    this.detach();
  }

  private get targetDocument(): Document | undefined {
    if (typeof document === "undefined") return undefined;
    if (typeof Node !== "undefined" && this.host instanceof Node && this.host.ownerDocument) {
      return this.host.ownerDocument;
    }
    return document;
  }

  private sync(): void {
    const isHostConnected =
      this.connected || (typeof this.host.isConnected === "boolean" ? this.host.isConnected : false);
    if (this._active && isHostConnected) {
      this.attach();
    } else {
      this.detach();
    }
  }

  private attach(): void {
    if (this.attached) return;
    const doc = this.targetDocument;
    if (!doc) return;
    for (const entry of this.listeners) {
      doc.addEventListener(entry.type, entry.listener as EventListener, entry.options);
    }
    this.attached = true;
    this.attachedDocument = doc;
  }

  private detach(): void {
    if (!this.attached) return;
    const doc = this.attachedDocument ?? this.targetDocument;
    this.attached = false;
    this.attachedDocument = undefined;
    if (doc) {
      for (const entry of this.listeners) {
        doc.removeEventListener(entry.type, entry.listener as EventListener, entry.options);
      }
    }
    this.onDeactivate?.();
  }
}
