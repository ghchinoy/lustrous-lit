import { css, html, nothing } from "lit";
import { customElement, state } from "lit/decorators.js";
import "@ghchinoy/lustrous-lit/components/lustrous-badge";
import "@ghchinoy/lustrous-lit/components/lustrous-box";
import "@ghchinoy/lustrous-lit/components/lustrous-button";
import "@ghchinoy/lustrous-lit/components/lustrous-flex";
import "@ghchinoy/lustrous-lit/components/lustrous-icon-button";
import "@ghchinoy/lustrous-lit/components/lustrous-image";
import "@ghchinoy/lustrous-lit/components/lustrous-live-region";
import "@ghchinoy/lustrous-lit/components/lustrous-pressable";
import "@ghchinoy/lustrous-lit/components/lustrous-progress-bar";
import "@ghchinoy/lustrous-lit/components/lustrous-search-bar";
import "@ghchinoy/lustrous-lit/components/lustrous-segmented-control";
import type { LustrousSegmentOption } from "@ghchinoy/lustrous-lit/components/lustrous-segmented-control";
import "@ghchinoy/lustrous-lit/components/lustrous-side-panel";
import { showSnack } from "@ghchinoy/lustrous-lit/components/lustrous-snackbar";
import "@ghchinoy/lustrous-lit/components/lustrous-text";
import {
  database,
  encrypted,
  formatListBulleted,
  grid,
  link,
  package as packageIcon,
  refresh,
  registerLustrousIcons,
  replay,
  scale,
  share2,
  sliders,
} from "@ghchinoy/lustrous-lit/icons";
import {
  darkColors,
  LustrousElement,
  lustrousBase,
  LustrousViewportController,
  type LustrousChangeEvent,
} from "@ghchinoy/lustrous-lit/theme";
import "../components/app-service-card.js";
import type { ServiceHealth, ServiceRecord } from "../components/app-service-card.js";

registerLustrousIcons({
  database,
  encrypted,
  formatListBulleted,
  grid,
  refresh,
  link,
  package: packageIcon,
  replay,
  scale,
  share2,
  sliders,
});

type StatusFilter = "all" | "healthy" | "degraded";
type LayoutMode = "grid" | "list";

const INITIAL_SERVICES: readonly ServiceRecord[] = [
  {
    id: "edge-gateway",
    name: "Edge Ingress Gateway",
    slug: "edge-gateway",
    summary: "Anycast TLS 1.3 termination, adaptive rate limiting, and zero-trust mTLS mesh routing.",
    owner: "Core Networking",
    region: "us-east1",
    version: "v2.14.2",
    status: "healthy",
    latencyP95: "11.2 ms",
    rps: "18.4k/s",
    uptimePercent: 99.99,
    endpoint: "https://edge-gateway.us-east1.meridian.internal/v2",
    icon: "globe",
  },
  {
    id: "telemetry-ingest",
    name: "Telemetry Ingest Pipeline",
    slug: "telemetry-ingest",
    summary: "High-cardinality OpenTelemetry span collector and columnar stream compactor.",
    owner: "Observability",
    region: "eu-west1",
    version: "v1.9.0-rc2",
    status: "degraded",
    latencyP95: "64.8 ms",
    rps: "9.1k/s",
    uptimePercent: 99.42,
    endpoint: "https://telemetry-ingest.eu-west1.meridian.internal/otlp",
    icon: "activity",
  },
  {
    id: "identity-broker",
    name: "Workload Identity Broker",
    slug: "identity-broker",
    summary: "Short-lived SPIFFE X.509 SVID issuance and hardware-backed OIDC token exchange.",
    owner: "Security Platform",
    region: "us-east1",
    version: "v3.4.1",
    status: "healthy",
    latencyP95: "8.6 ms",
    rps: "6.2k/s",
    uptimePercent: 100,
    endpoint: "https://identity-broker.us-east1.meridian.internal/v3",
    icon: "encrypted",
  },
  {
    id: "artifact-registry",
    name: "Artifact Attestation Store",
    slug: "artifact-registry",
    summary: "Content-addressable OCI layer mirror with transparent SBOM verification.",
    owner: "Release Engineering",
    region: "ap-northeast1",
    version: "v2.8.0",
    status: "deploying",
    latencyP95: "22.5 ms",
    rps: "3.7k/s",
    uptimePercent: 99.96,
    endpoint: "https://artifacts.ap-northeast1.meridian.internal/oci",
    icon: "package",
  },
  {
    id: "policy-engine",
    name: "Quota & Policy Evaluator",
    slug: "policy-engine",
    summary: "Distributed admission policy evaluation and regional token-bucket quota enforcement.",
    owner: "Governance",
    region: "eu-west1",
    version: "v1.18.4",
    status: "healthy",
    latencyP95: "4.9 ms",
    rps: "24.0k/s",
    uptimePercent: 99.98,
    endpoint: "https://policy-engine.eu-west1.meridian.internal/v1",
    icon: "scale",
  },
  {
    id: "state-coordinator",
    name: "Consensus State Ledger",
    slug: "state-coordinator",
    summary: "Multi-region Raft configuration store backing service discovery and rollout locks.",
    owner: "Storage Systems",
    region: "ap-northeast1",
    version: "v4.2.1",
    status: "healthy",
    latencyP95: "14.1 ms",
    rps: "5.4k/s",
    uptimePercent: 99.99,
    endpoint: "https://consensus.ap-northeast1.meridian.internal/raft",
    icon: "database",
  },
];

/** Builds a self-contained SVG topology diagram URL using Lustrous palette tokens. */
function createTopologyDiagramUrl(service: ServiceRecord): string {
  const bg = darkColors.background ?? "";
  const panel = darkColors["surface-container"] ?? "";
  const stroke = darkColors.outline ?? "";
  const primary = darkColors.primary ?? "";
  const tertiary = darkColors.tertiary ?? "";
  const warning = darkColors.warning ?? "";
  const fg = darkColors["on-surface"] ?? "";
  const muted = darkColors["on-surface-variant"] ?? "";
  const statusColor = service.status === "degraded" ? warning : service.status === "deploying" ? primary : tertiary;
  const statusBadge =
    service.status === "degraded"
      ? "▲ DEGRADED"
      : service.status === "deploying"
        ? "◆ DEPLOYING"
        : "● HEALTHY";
  const statusDash =
    service.status === "degraded"
      ? ` stroke-dasharray="8 4"`
      : service.status === "deploying"
        ? ` stroke-dasharray="3 4"`
        : "";

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
    <rect width="960" height="540" fill="${bg}"/>
    <g stroke="${stroke}" stroke-width="2" stroke-dasharray="6 6" fill="none">
      <line x1="250" y1="270" x2="370" y2="180"/>
      <line x1="250" y1="270" x2="370" y2="360"/>
      <line x1="590" y1="180" x2="710" y2="270"/>
      <line x1="590" y1="360" x2="710" y2="270"/>
    </g>
    <rect x="60" y="215" width="190" height="110" rx="18" fill="${panel}" stroke="${primary}" stroke-width="2"/>
    <text x="84" y="258" fill="${fg}" font-family="system-ui, sans-serif" font-size="18" font-weight="600">Anycast Ingress</text>
    <text x="84" y="286" fill="${muted}" font-family="ui-monospace, monospace" font-size="14">${service.rps} TLS 1.3</text>

    <rect x="370" y="115" width="220" height="128" rx="18" fill="${panel}" stroke="${statusColor}" stroke-width="2.5"${statusDash}/>
    <text x="394" y="156" fill="${fg}" font-family="system-ui, sans-serif" font-size="17" font-weight="600">${service.slug}-az1</text>
    <text x="394" y="184" fill="${muted}" font-family="ui-monospace, monospace" font-size="14">${service.region} · ${service.version}</text>
    <text x="394" y="216" fill="${statusColor}" font-family="ui-monospace, monospace" font-size="13" font-weight="700">${statusBadge}</text>

    <rect x="370" y="297" width="220" height="128" rx="18" fill="${panel}" stroke="${statusColor}" stroke-width="2.5"${statusDash}/>
    <text x="394" y="338" fill="${fg}" font-family="system-ui, sans-serif" font-size="17" font-weight="600">${service.slug}-az2</text>
    <text x="394" y="366" fill="${muted}" font-family="ui-monospace, monospace" font-size="14">P95 ${service.latencyP95}</text>
    <text x="394" y="398" fill="${statusColor}" font-family="ui-monospace, monospace" font-size="13" font-weight="700">${statusBadge}</text>

    <rect x="710" y="215" width="190" height="110" rx="18" fill="${panel}" stroke="${stroke}" stroke-width="2"/>
    <text x="734" y="258" fill="${fg}" font-family="system-ui, sans-serif" font-size="18" font-weight="600">State &amp; OTLP</text>
    <text x="734" y="286" fill="${muted}" font-family="ui-monospace, monospace" font-size="14">${service.uptimePercent}% SLO</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

/**
 * `<meridian-services-page>` — Interactive service catalog showcasing `<lustrous-search-bar>`,
 * `<lustrous-segmented-control>`, `<lustrous-popover>`, `<lustrous-side-panel>` (`split` vs
 * `takeover` via `LustrousViewportController`), `<lustrous-image>` inside `<lustrous-photo-lightbox>`,
 * `<lustrous-bottom-sheet>`, and modal `<lustrous-dialog>` with `showSnack()` Undo.
 */
@customElement("meridian-services-page")
export class MeridianServicesPage extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        min-width: 0;
      }
      .workspace {
        display: flex;
        flex: 1 1 auto;
        min-height: 0;
        min-width: 0;
        width: 100%;
      }
      .catalog-pane {
        flex: 1 1 auto;
        min-width: 0;
        min-height: 0;
        overflow-y: auto;
      }
      .catalog-pane[hidden] {
        display: none;
      }
      .inspector-pane {
        flex: 0 0 400px;
        width: 400px;
        max-width: 100%;
        min-height: 0;
      }
      .inspector-pane.takeover {
        flex: 1 1 auto;
        width: 100%;
      }
      .inspector-pane:not([open]) {
        display: none;
      }
      .cards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: var(--lustrous-space-l);
      }
      .cards-list {
        display: flex;
        flex-direction: column;
        gap: var(--lustrous-space-m);
      }
      .search-box {
        flex: 1 1 260px;
        min-width: 200px;
      }
      .mono {
        font-family: var(--lustrous-font-code);
        font-variant-numeric: tabular-nums;
      }
    `,
  ];

  private readonly viewport = new LustrousViewportController(this);

  @state() private services: readonly ServiceRecord[] = INITIAL_SERVICES;
  @state() private query = "";
  @state() private statusFilter: StatusFilter = "all";
  @state() private layoutMode: LayoutMode = "grid";
  @state() private selectedServiceId: string | null = "edge-gateway";
  @state() private shareServiceId: string | null = null;
  @state() private restartServiceId: string | null = null;
  @state() private shareSheetReady = false;
  @state() private restartDialogReady = false;
  @state() private topologyLightboxReady = false;
  @state() private topologyLightboxOpen = false;
  @state() private policyPopoverReady = false;
  @state() private policyPopoverOpen = false;
  @state() private syncingService = false;
  @state() private restartReason = "";
  @state() private filterAnnouncement = "";
  @state() private filterAnnouncementKey = 0;

  private panelReturnFocus: HTMLElement | null = null;
  private searchAnnounceTimer?: ReturnType<typeof setTimeout>;
  private syncTimer?: ReturnType<typeof setTimeout>;

  override disconnectedCallback(): void {
    this.clearSearchAnnounceTimer();
    if (this.syncTimer !== undefined) {
      clearTimeout(this.syncTimer);
      this.syncTimer = undefined;
    }
    super.disconnectedCallback();
  }

  private clearSearchAnnounceTimer(): void {
    if (this.searchAnnounceTimer !== undefined) {
      clearTimeout(this.searchAnnounceTimer);
      this.searchAnnounceTimer = undefined;
    }
  }

  private formatFilterAnnouncement(count: number): string {
    if (count === 0) return "No matching services";
    return count === 1 ? "1 matching service" : `${count} matching services`;
  }

  private announceFilterResults(): void {
    this.clearSearchAnnounceTimer();
    this.filterAnnouncement = this.formatFilterAnnouncement(this.filteredServices.length);
    this.filterAnnouncementKey += 1;
  }

  private scheduleSearchAnnouncement(): void {
    this.clearSearchAnnounceTimer();
    this.searchAnnounceTimer = setTimeout(() => {
      this.searchAnnounceTimer = undefined;
      this.announceFilterResults();
    }, 300);
  }

  private findServiceCardButton(serviceId: string | null): HTMLElement | null {
    if (!serviceId) return null;
    const cards = this.renderRoot.querySelectorAll<HTMLElement & { service?: ServiceRecord }>("app-service-card");
    for (const card of cards) {
      if (card.service?.id === serviceId) {
        return card.shadowRoot?.querySelector<HTMLElement>("button.primary") ?? null;
      }
    }
    return null;
  }

  private closeSidePanel(): void {
    if (!this.panelReturnFocus?.isConnected) {
      this.panelReturnFocus = this.findServiceCardButton(this.selectedServiceId);
    }
    this.selectedServiceId = null;
  }

  private get statusOptions(): LustrousSegmentOption[] {
    const healthyCount = this.services.filter((s) => s.status === "healthy").length;
    const degradedCount = this.services.filter((s) => s.status === "degraded").length;
    return [
      { value: "all", label: "All", badge: this.services.length },
      { value: "healthy", label: "Healthy", badge: healthyCount },
      { value: "degraded", label: "Degraded", badge: degradedCount },
    ];
  }

  private readonly layoutOptions: LustrousSegmentOption[] = [
    { value: "grid", label: "Grid", icon: "grid" },
    { value: "list", label: "List", icon: "formatListBulleted" },
  ];

  private get filteredServices(): readonly ServiceRecord[] {
    const q = this.query.trim().toLowerCase();
    return this.services.filter((s) => {
      if (this.statusFilter !== "all" && s.status !== this.statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.owner.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q)
      );
    });
  }

  private get selectedService(): ServiceRecord | undefined {
    return this.services.find((s) => s.id === this.selectedServiceId);
  }

  private get shareService(): ServiceRecord | undefined {
    return this.services.find((s) => s.id === this.shareServiceId);
  }

  private get restartService(): ServiceRecord | undefined {
    return this.services.find((s) => s.id === this.restartServiceId);
  }

  private handleSelectService(e: CustomEvent<{ serviceId: string }>): void {
    const card = e
      .composedPath()
      .find((node): node is HTMLElement => node instanceof HTMLElement && node.tagName === "APP-SERVICE-CARD");
    this.panelReturnFocus =
      card?.shadowRoot?.querySelector<HTMLElement>("button.primary") ?? this.findServiceCardButton(e.detail.serviceId);
    this.selectedServiceId = e.detail.serviceId;
  }

  private async openShareService(serviceId: string): Promise<void> {
    if (!this.shareSheetReady) {
      await Promise.all([
        import("@ghchinoy/lustrous-lit/components/lustrous-bottom-sheet"),
        import("@ghchinoy/lustrous-lit/components/lustrous-code-block"),
      ]);
      this.shareSheetReady = true;
    }
    this.shareServiceId = serviceId;
  }

  private async openRestartService(serviceId: string): Promise<void> {
    if (!this.restartDialogReady) {
      await Promise.all([
        import("@ghchinoy/lustrous-lit/components/lustrous-dialog"),
        import("@ghchinoy/lustrous-lit/components/lustrous-text-input"),
      ]);
      this.restartDialogReady = true;
    }
    this.restartReason = "";
    this.restartServiceId = serviceId;
  }

  private async openTopologyLightbox(): Promise<void> {
    if (!this.topologyLightboxReady) {
      await import("@ghchinoy/lustrous-lit/components/lustrous-photo-lightbox");
      this.topologyLightboxReady = true;
    }
    this.topologyLightboxOpen = true;
  }

  private async openPolicyPopover(): Promise<void> {
    if (!this.policyPopoverReady) {
      await import("@ghchinoy/lustrous-lit/components/lustrous-popover");
      this.policyPopoverReady = true;
    }
    this.policyPopoverOpen = true;
  }

  private handleShareService(e: CustomEvent<{ serviceId: string }>): void {
    void this.openShareService(e.detail.serviceId);
  }

  private handleRequestRestart(e: CustomEvent<{ serviceId: string }>): void {
    void this.openRestartService(e.detail.serviceId);
  }

  private syncSelectedService(service: ServiceRecord): void {
    if (this.syncingService) return;
    this.syncingService = true;
    this.syncTimer = setTimeout(() => {
      this.syncTimer = undefined;
      this.syncingService = false;
      showSnack(`Synced live mesh telemetry for ${service.name}.`, { variant: "default" });
    }, 900);
  }

  private handleRestartSubmit(e: Event): void {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const reason = String(data.get("reason") ?? "").trim();
    this.confirmRestart(reason);
  }

  private confirmRestart(reason = ""): void {
    const target = this.restartService;
    if (!target) return;
    const previousSnapshot = this.services;
    const prevStatus: ServiceHealth = target.status;
    this.services = this.services.map((s) =>
      s.id === target.id
        ? {
            ...s,
            status: "deploying",
            latencyP95: prevStatus === "degraded" ? "19.4 ms" : s.latencyP95,
          }
        : s,
    );
    this.restartServiceId = null;
    this.restartReason = "";

    const suffix = reason ? ` (${reason})` : "";
    showSnack(`Rolling restart started for ${target.name}${suffix}.`, {
      variant: "positive",
      action: {
        label: "Undo",
        onClick: () => {
          this.services = previousSnapshot;
          showSnack(`Reverted rolling restart for ${target.name}.`, { variant: "default" });
        },
      },
    });
  }

  private renderSidePanel(selected: ServiceRecord | undefined, isTakeover: boolean) {
    const diagramUrl = selected ? createTopologyDiagramUrl(selected) : "";
    return html`
      <lustrous-side-panel
        class="inspector-pane ${isTakeover ? "takeover" : ""}"
        root-tag="div"
        presentation=${isTakeover ? "takeover" : "split"}
        shadow="1"
        .open=${Boolean(selected)}
        .returnFocus=${this.panelReturnFocus}
        label=${selected ? `${selected.name} inspector` : "Service inspector"}
        @lustrous-close-request=${(e: CustomEvent) => {
          if (e.target === e.currentTarget) {
            this.closeSidePanel();
          }
        }}
      >
        ${selected
          ? html`
              <lustrous-box slot="header" padding="l" border-bottom>
                <lustrous-flex align="center" justify="space-between" gap="s">
                  <lustrous-flex direction="column" gap="xs">
                    <lustrous-text heading="2" variant="headline-small">${selected.name}</lustrous-text>
                    <lustrous-text variant="caption" muted class="mono">
                      ${selected.owner} · ${selected.region}
                    </lustrous-text>
                  </lustrous-flex>
                  <lustrous-flex align="center" gap="xs">
                    <lustrous-icon-button
                      icon="refresh"
                      size="s"
                      variant="on-surface"
                      touch-target
                      ?loading=${this.syncingService}
                      aria-label="Refresh ${selected.name} telemetry"
                      @click=${() => {
                        this.syncSelectedService(selected);
                      }}
                    ></lustrous-icon-button>
                    <lustrous-icon-button
                      icon="close"
                      size="s"
                      variant="on-surface"
                      touch-target
                      aria-label="Close service details"
                      @click=${() => {
                        this.closeSidePanel();
                      }}
                    ></lustrous-icon-button>
                  </lustrous-flex>
                </lustrous-flex>
              </lustrous-box>

              <lustrous-box padding="l">
                <lustrous-flex direction="column" gap="l">
                  <lustrous-flex direction="column" gap="xs">
                    <lustrous-text variant="overline" muted>Live Mesh Topology (Click to Expand)</lustrous-text>
                    ${this.topologyLightboxReady
                      ? html`<lustrous-photo-lightbox
                          .open=${this.topologyLightboxOpen}
                          .src=${diagramUrl}
                          heading="${selected.name} mesh topology"
                          aria-description="High-resolution regional ingress and availability-zone mesh diagram"
                          @lustrous-toggle=${(e: CustomEvent<{ open: boolean }>) => {
                            if (e.target === e.currentTarget) {
                              this.topologyLightboxOpen = e.detail.open;
                            }
                          }}
                        >
                          <lustrous-pressable
                            slot="trigger"
                            border
                            border-radius="l"
                            overflow="hidden"
                            width="full"
                            aria-describedby="topology-summary"
                          >
                            <lustrous-image
                              .src=${diagramUrl}
                              crossorigin="anonymous"
                              alt="${selected.name} mesh topology (${selected.status}) — activate to expand"
                              aspect-ratio="16/9"
                              object-fit="cover"
                            ></lustrous-image>
                          </lustrous-pressable>
                        </lustrous-photo-lightbox>`
                      : html`<lustrous-pressable
                          border
                          border-radius="l"
                          overflow="hidden"
                          width="full"
                          aria-describedby="topology-summary"
                          @click=${() => {
                            void this.openTopologyLightbox();
                          }}
                        >
                          <lustrous-image
                            .src=${diagramUrl}
                            crossorigin="anonymous"
                            alt="${selected.name} mesh topology (${selected.status}) — activate to expand"
                            aspect-ratio="16/9"
                            object-fit="cover"
                          ></lustrous-image>
                        </lustrous-pressable>`}
                    <lustrous-text id="topology-summary" variant="caption" muted>
                      Anycast Ingress (${selected.rps} TLS 1.3) routes to ${selected.slug}-az1 and
                      ${selected.slug}-az2 (${selected.status}, ${selected.region}, ${selected.version}, P95
                      ${selected.latencyP95}), backed by State &amp; OTLP (${selected.uptimePercent}% SLO).
                    </lustrous-text>
                  </lustrous-flex>

                  <lustrous-text variant="body-small" muted>${selected.summary}</lustrous-text>

                  <lustrous-box background="surface-container-low" border border-radius="l" padding="m">
                    <lustrous-flex direction="column" gap="s">
                      <lustrous-flex align="center" justify="space-between">
                        <lustrous-text variant="body-small" muted>Release Revision</lustrous-text>
                        <lustrous-badge tone="cobalt">${selected.version}</lustrous-badge>
                      </lustrous-flex>
                      <lustrous-flex align="center" justify="space-between">
                        <lustrous-text variant="body-small" muted>P95 Tail Latency</lustrous-text>
                        <lustrous-text variant="body-small-emphasized" class="mono">
                          ${selected.latencyP95}
                        </lustrous-text>
                      </lustrous-flex>
                      <lustrous-flex align="center" justify="space-between">
                        <lustrous-text variant="body-small" muted>Sustained Throughput</lustrous-text>
                        <lustrous-text variant="body-small-emphasized" class="mono">
                          ${selected.rps}
                        </lustrous-text>
                      </lustrous-flex>
                      <lustrous-flex direction="column" gap="xs">
                        <lustrous-flex align="center" justify="space-between">
                          <lustrous-text variant="body-small" muted>30-Day Uptime SLO</lustrous-text>
                          <lustrous-text variant="caption" class="mono">${selected.uptimePercent}%</lustrous-text>
                        </lustrous-flex>
                        <lustrous-progress-bar
                          .value=${selected.uptimePercent}
                          tone=${selected.status === "degraded" ? "warning" : "positive"}
                          label="${selected.name} 30-day uptime"
                        ></lustrous-progress-bar>
                      </lustrous-flex>
                    </lustrous-flex>
                  </lustrous-box>
                </lustrous-flex>
              </lustrous-box>

              <lustrous-box slot="footer" padding="l" border-top>
                <lustrous-flex align="center" justify="end" wrap="wrap" gap="s">
                  <lustrous-button
                    variant="outline"
                    size="s"
                    icon="share2"
                    @click=${() => {
                      void this.openShareService(selected.id);
                    }}
                  >
                    Share Endpoint
                  </lustrous-button>
                  <lustrous-button
                    variant="tonal"
                    size="s"
                    icon="replay"
                    @click=${() => {
                      void this.openRestartService(selected.id);
                    }}
                  >
                    Restart Pods
                  </lustrous-button>
                </lustrous-flex>
              </lustrous-box>
            `
          : nothing}
      </lustrous-side-panel>
    `;
  }

  protected override render() {
    const selected = this.selectedService;
    const isTakeover = this.viewport.isShellMobile;
    const hideCatalogForTakeover = isTakeover && Boolean(selected);
    const filtered = this.filteredServices;
    const shareTarget = this.shareService;
    const restartTarget = this.restartService;

    return html`
      <div
        class="workspace"
        @meridian-service-select=${this.handleSelectService}
        @meridian-service-share=${this.handleShareService}
        @meridian-service-restart=${this.handleRequestRestart}
      >
        <div class="catalog-pane" ?hidden=${hideCatalogForTakeover}>
          <lustrous-box padding="2xl" mobile-padding="l">
            <lustrous-flex direction="column" gap="xl">
              <lustrous-flex
                align="center"
                mobile-align="stretch"
                justify="space-between"
                mobile-direction="column"
                gap="m"
              >
                <lustrous-flex direction="column" gap="xs">
                  <lustrous-text heading="1" variant="headline-large">Service Mesh Catalog</lustrous-text>
                  <lustrous-text variant="body-medium" muted>
                    Select any service to inspect live topology, SLO posture, and rolling pod controls.
                  </lustrous-text>
                </lustrous-flex>

                ${this.policyPopoverReady
                  ? html`<lustrous-popover
                      .open=${this.policyPopoverOpen}
                      heading="SLO Burn-Rate Policy"
                      size="m"
                      side="bottom"
                      align="end"
                      collision-padding="16"
                      mobile-drawer
                      close-label="Close SLO policy inspector"
                      @lustrous-toggle=${(e: CustomEvent<{ open: boolean }>) => {
                        if (e.target === e.currentTarget) {
                          this.policyPopoverOpen = e.detail.open;
                        }
                      }}
                    >
                      <lustrous-button slot="trigger" variant="tonal" size="s" icon="sliders">
                        SLO Policy
                      </lustrous-button>
                      <lustrous-flex slot="content" direction="column" gap="s">
                        <lustrous-text variant="body-small" muted>
                          Automated canary halts trigger whenever 5-minute error burn exceeds 14.4x budget.
                        </lustrous-text>
                        <lustrous-box background="surface-container" border-radius="m" padding="s">
                          <lustrous-flex direction="column" gap="xs">
                            <lustrous-flex justify="space-between">
                              <lustrous-text variant="caption" muted>Availability Target</lustrous-text>
                              <lustrous-text variant="caption" class="mono">99.95%</lustrous-text>
                            </lustrous-flex>
                            <lustrous-flex justify="space-between">
                              <lustrous-text variant="caption" muted>P95 Latency Ceiling</lustrous-text>
                              <lustrous-text variant="caption" class="mono">25.0 ms</lustrous-text>
                            </lustrous-flex>
                            <lustrous-flex justify="space-between">
                              <lustrous-text variant="caption" muted>Auto-Drain Window</lustrous-text>
                              <lustrous-text variant="caption" class="mono">45s</lustrous-text>
                            </lustrous-flex>
                          </lustrous-flex>
                        </lustrous-box>
                      </lustrous-flex>
                    </lustrous-popover>`
                  : html`<lustrous-button
                      variant="tonal"
                      size="s"
                      icon="sliders"
                      aria-haspopup="dialog"
                      aria-expanded="false"
                      @click=${() => {
                        void this.openPolicyPopover();
                      }}
                    >
                      SLO Policy
                    </lustrous-button>`}
              </lustrous-flex>

              <lustrous-flex align="center" wrap="wrap" gap="m">
                <div class="search-box">
                  <lustrous-search-bar
                    variant="outlined"
                    size="m"
                    placeholder="Filter by service, owner, or region…"
                    aria-label="Filter services"
                    .value=${this.query}
                    @input=${(e: Event) => {
                      this.query = (e.currentTarget as HTMLElement & { value: string }).value;
                      this.scheduleSearchAnnouncement();
                    }}
                    @lustrous-clear=${() => {
                      this.query = "";
                      this.announceFilterResults();
                    }}
                  ></lustrous-search-bar>
                </div>

                <lustrous-segmented-control
                  label="Filter by health status"
                  size="m"
                  .options=${this.statusOptions}
                  .value=${this.statusFilter}
                  @lustrous-change=${(e: LustrousChangeEvent) => {
                    if (e.detail.value && e.detail.value !== this.statusFilter) {
                      this.statusFilter = e.detail.value as StatusFilter;
                      this.announceFilterResults();
                    }
                  }}
                ></lustrous-segmented-control>

                <lustrous-segmented-control
                  label="Catalog layout"
                  size="m"
                  .options=${this.layoutOptions}
                  .value=${this.layoutMode}
                  @lustrous-change=${(e: LustrousChangeEvent) => {
                    if (e.detail.value) this.layoutMode = e.detail.value as LayoutMode;
                  }}
                ></lustrous-segmented-control>
              </lustrous-flex>

              ${filtered.length === 0
                ? html`
                    <lustrous-box background="surface-bright" border border-radius="xl" padding="2xl">
                      <lustrous-flex direction="column" align="center" gap="s">
                        <lustrous-text variant="body-large-emphasized">No matching services</lustrous-text>
                        <lustrous-text variant="body-small" muted>
                          Clear your search query or switch the status filter back to All.
                        </lustrous-text>
                        <lustrous-button
                          variant="outline"
                          size="s"
                          @click=${() => {
                            this.query = "";
                            this.statusFilter = "all";
                            this.announceFilterResults();
                          }}
                        >
                          Reset Filters
                        </lustrous-button>
                      </lustrous-flex>
                    </lustrous-box>
                  `
                : html`
                    <div class=${this.layoutMode === "grid" ? "cards-grid" : "cards-list"}>
                      ${filtered.map(
                        (svc) => html`
                          <app-service-card
                            .service=${svc}
                            ?selected=${svc.id === this.selectedServiceId}
                          ></app-service-card>
                        `,
                      )}
                    </div>
                  `}
            </lustrous-flex>
          </lustrous-box>
        </div>

        ${this.renderSidePanel(selected, isTakeover)}
      </div>

      <lustrous-live-region
        region-role="status"
        .message=${this.filterAnnouncement}
        announcement-key=${String(this.filterAnnouncementKey)}
      ></lustrous-live-region>

      ${this.shareSheetReady
        ? html`<lustrous-bottom-sheet
            .open=${Boolean(shareTarget)}
            default-snap-point="1"
            label=${shareTarget ? `Share ${shareTarget.name}` : "Share service endpoint"}
            aria-description="Internal mesh healthz curl command for on-call handoffs."
            @lustrous-toggle=${(e: CustomEvent<{ open: boolean }>) => {
              if (e.target === e.currentTarget && !e.detail.open) {
                this.shareServiceId = null;
              }
            }}
          >
            ${shareTarget
              ? html`
                  <lustrous-flex direction="column" gap="l" padding-top="s">
                    <lustrous-flex direction="column" gap="xs">
                      <lustrous-text heading="2" variant="headline-small">
                        Share ${shareTarget.name}
                      </lustrous-text>
                      <lustrous-text variant="body-small" muted>
                        Internal mesh endpoint and curl health check for on-call handoffs.
                      </lustrous-text>
                    </lustrous-flex>

                    <lustrous-code-block
                      label="Internal Mesh Endpoint"
                      .code=${`curl -H "Authorization: Bearer $SVID_TOKEN" ${shareTarget.endpoint}/healthz`}
                    ></lustrous-code-block>

                    <lustrous-flex justify="end" gap="s">
                      <lustrous-button
                        variant="on-surface"
                        @click=${() => {
                          this.shareServiceId = null;
                        }}
                      >
                        Done
                      </lustrous-button>
                      <lustrous-button
                        variant="accent"
                        icon="link"
                        @click=${() => {
                          const name = shareTarget.name;
                          this.shareServiceId = null;
                          showSnack(`Copied mesh endpoint for ${name}.`, { variant: "positive" });
                        }}
                      >
                        Copy Deep Link
                      </lustrous-button>
                    </lustrous-flex>
                  </lustrous-flex>
                `
              : nothing}
          </lustrous-bottom-sheet>`
        : nothing}

      ${this.restartDialogReady
        ? html`<lustrous-dialog
            modal
            dismissible
            size="m"
            heading=${restartTarget ? `Restart ${restartTarget.name}?` : "Restart service?"}
            aria-description="Drains active connections across the region with a 45-second grace period before cycling pods."
            actions-layout="split"
            primary-action="Restart Rolling Pods"
            primary-action-type="submit"
            primary-action-form="meridian-restart-form"
            secondary-action="Cancel"
            .open=${Boolean(restartTarget)}
            @lustrous-toggle=${(e: CustomEvent<{ open: boolean }>) => {
              if (e.target === e.currentTarget && !e.detail.open) {
                this.restartServiceId = null;
              }
            }}
            @lustrous-action=${(e: CustomEvent<{ action: "primary" | "secondary" }>) => {
              if (e.target !== e.currentTarget) return;
              if (e.detail.action === "secondary") {
                this.restartServiceId = null;
              }
            }}
          >
            ${restartTarget
              ? html`
                  <form id="meridian-restart-form" @submit=${this.handleRestartSubmit}>
                    <lustrous-flex direction="column" gap="m">
                      <lustrous-text variant="body-medium">
                        This drains existing connections across <strong>${restartTarget.region}</strong> with a 45-second
                        grace period and cycles pods on revision <strong>${restartTarget.version}</strong>.
                      </lustrous-text>
                      <lustrous-text-input
                        name="reason"
                        label="Change Ticket or Reason"
                        placeholder="e.g. CHG-4812 — mitigate tail latency"
                        supporting-text="Recorded in the rollout audit log via cross-shadow form submission"
                        required
                        .value=${this.restartReason}
                        @input=${(e: Event) => {
                          this.restartReason = (e.currentTarget as HTMLElement & { value: string }).value;
                        }}
                      ></lustrous-text-input>
                      <lustrous-box background="warning-container" border-radius="m" padding="m">
                        <lustrous-text variant="body-small">
                          Active canary observers will pause automatic promotion until all replacement pods pass readiness.
                        </lustrous-text>
                      </lustrous-box>
                    </lustrous-flex>
                  </form>
                `
              : nothing}
          </lustrous-dialog>`
        : nothing}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "meridian-services-page": MeridianServicesPage;
  }
}
