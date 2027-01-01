import { css, html, nothing } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import "@ghchinoy/lustrous-lit/components/lustrous-box";
import "@ghchinoy/lustrous-lit/components/lustrous-button";
import "@ghchinoy/lustrous-lit/components/lustrous-checkbox";
import type { LustrousCheckbox } from "@ghchinoy/lustrous-lit/components/lustrous-checkbox";
import "@ghchinoy/lustrous-lit/components/lustrous-collapsible-container";
import "@ghchinoy/lustrous-lit/components/lustrous-flex";
import "@ghchinoy/lustrous-lit/components/lustrous-grid";
import "@ghchinoy/lustrous-lit/components/lustrous-radio-group";
import type { LustrousRadio, LustrousRadioGroup } from "@ghchinoy/lustrous-lit/components/lustrous-radio-group";
import "@ghchinoy/lustrous-lit/components/lustrous-segmented-list";
import "@ghchinoy/lustrous-lit/components/lustrous-select";
import type { LustrousSelect, LustrousSelectOption } from "@ghchinoy/lustrous-lit/components/lustrous-select";
import { showSnack } from "@ghchinoy/lustrous-lit/components/lustrous-snackbar";
import "@ghchinoy/lustrous-lit/components/lustrous-switch";
import "@ghchinoy/lustrous-lit/components/lustrous-text";
import "@ghchinoy/lustrous-lit/components/lustrous-text-area";
import "@ghchinoy/lustrous-lit/components/lustrous-text-input";
import type { LustrousTextInput } from "@ghchinoy/lustrous-lit/components/lustrous-text-input";
import { domain, mail, registerLustrousIcons } from "@ghchinoy/lustrous-lit/icons";
import { LustrousElement, lustrousBase } from "@ghchinoy/lustrous-lit/theme";

registerLustrousIcons({ domain, mail });

const REGION_OPTIONS: readonly LustrousSelectOption[] = [
  {
    value: "us-east1",
    label: "US East (Virginia)",
    description: "Primary control plane · 3 availability zones",
    icon: "globe",
    group: "Americas",
  },
  {
    value: "us-west2",
    label: "US West (Oregon)",
    description: "Low-carbon hydro cluster · 3 availability zones",
    icon: "globe",
    group: "Americas",
  },
  {
    value: "eu-west1",
    label: "EU West (Belgium)",
    description: "GDPR sovereign residency · 3 availability zones",
    icon: "shield",
    group: "Europe",
  },
  {
    value: "ap-northeast1",
    label: "Asia Pacific (Tokyo)",
    description: "Edge PoP hub · 3 availability zones",
    icon: "bolt",
    group: "Asia Pacific",
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * `<meridian-settings-page>` — Native `<form>` integration showcasing `ElementInternals`
 * form association (`new FormData(form)`, `required` + email validation, `form.reset()`,
 * and polite `role="status"` announcements).
 */
@customElement("meridian-settings-page")
export class MeridianSettingsPage extends LustrousElement {
  static override styles = [
    lustrousBase,
    css`
      :host {
        display: block;
        min-width: 0;
      }
      form {
        margin: 0;
      }
      .status-row {
        min-height: 24px;
      }
    `,
  ];

  @query("form") private formEl!: HTMLFormElement;
  @query("#workspace-name") private workspaceInput!: LustrousTextInput;
  @query("#alert-email") private emailInput!: LustrousTextInput;
  @query("#primary-region") private regionSelect!: LustrousSelect;
  @query("#release-channel") private channelGroup!: LustrousRadioGroup;
  @query("#confirm-policy") private confirmCheckbox!: LustrousCheckbox;

  @state() private workspaceError: string | null = null;
  @state() private emailError: string | null = null;
  @state() private regionError: string | null = null;
  @state() private channelError: string | null = null;
  @state() private confirmError: string | null = null;
  @state() private statusAnnouncement = "";

  private validateWorkspaceField(): boolean {
    const raw = this.workspaceInput?.value.trim() ?? "";
    if (!raw) {
      this.workspaceError = "Enter a workspace name (for example, Meridian Production).";
      return false;
    }
    this.workspaceError = null;
    return true;
  }

  private validateEmailField(): boolean {
    const raw = this.emailInput?.value.trim() ?? "";
    if (!raw) {
      this.emailError = "Enter an on-call alert email (for example, oncall@meridian.example).";
      return false;
    }
    if (!EMAIL_PATTERN.test(raw)) {
      this.emailError = "Enter a valid email address (for example, oncall@meridian.example).";
      return false;
    }
    this.emailError = null;
    return true;
  }

  private validateRegionField(): boolean {
    const raw = this.regionSelect?.value.trim() ?? "";
    if (!raw) {
      this.regionError = "Select a primary control-plane region from the list.";
      return false;
    }
    this.regionError = null;
    return true;
  }

  private validateChannelField(): boolean {
    const raw = this.channelGroup?.value.trim() ?? "";
    if (!raw) {
      this.channelError = "Choose a release channel (Rapid Canary, Progressive Production, or Pinned Enterprise).";
      return false;
    }
    this.channelError = null;
    return true;
  }

  private validateConfirmField(): boolean {
    if (!this.confirmCheckbox?.checked) {
      this.confirmError = "Check this box to confirm regional data-residency compliance before saving.";
      return false;
    }
    this.confirmError = null;
    return true;
  }

  private handleWorkspaceInput(): void {
    if (this.workspaceError !== null) {
      this.validateWorkspaceField();
    }
  }

  private handleEmailInput(): void {
    if (this.emailError !== null) {
      this.validateEmailField();
    }
  }

  private handleRegionChange(): void {
    if (this.regionError !== null) {
      this.validateRegionField();
    }
  }

  private handleChannelChange(): void {
    if (this.channelError !== null) {
      this.validateChannelField();
    }
  }

  private handleConfirmChange(): void {
    if (this.confirmError !== null) {
      this.validateConfirmField();
    }
  }

  private handleSubmit(e: SubmitEvent): void {
    e.preventDefault();
    const workspaceOk = this.validateWorkspaceField();
    const emailOk = this.validateEmailField();
    const regionOk = this.validateRegionField();
    const channelOk = this.validateChannelField();
    const confirmOk = this.validateConfirmField();

    const invalidCount = [workspaceOk, emailOk, regionOk, channelOk, confirmOk].filter((ok) => !ok).length;
    if (invalidCount > 0) {
      if (!workspaceOk) {
        this.workspaceInput?.focus();
      } else if (!emailOk) {
        this.emailInput?.focus();
      } else if (!regionOk) {
        this.regionSelect?.focus();
      } else if (!channelOk) {
        const firstRadio = this.channelGroup?.querySelector<LustrousRadio>("lustrous-radio:not([disabled])");
        firstRadio?.focus();
      } else if (!confirmOk) {
        this.confirmCheckbox?.focus();
      }
      this.statusAnnouncement =
        invalidCount === 1
          ? "Please fix 1 validation error before saving."
          : `Please fix ${invalidCount} validation errors before saving.`;
      return;
    }

    const data = new FormData(this.formEl);
    const workspace = String(data.get("workspace") ?? "");
    const region = String(data.get("region") ?? "");
    const channel = String(data.get("channel") ?? "");
    const autoRollback = data.get("autoRollback") === "on" ? "enabled" : "disabled";

    const summary = `Saved settings for "${workspace}" (${region}, ${channel} channel, auto-rollback ${autoRollback}).`;
    this.statusAnnouncement = summary;
    showSnack(summary, { variant: "positive" });
  }

  private handleReset(): void {
    this.workspaceError = null;
    this.emailError = null;
    this.regionError = null;
    this.channelError = null;
    this.confirmError = null;
    this.statusAnnouncement = "Workspace settings restored to their initial defaults.";
  }

  protected override render() {
    return html`
      <lustrous-box padding="2xl" mobile-padding="l" max-width="880" margin-inline="auto">
        <form novalidate @submit=${this.handleSubmit} @reset=${this.handleReset}>
          <lustrous-flex direction="column" gap="2xl">
            <lustrous-flex direction="column" gap="xs">
              <lustrous-text heading="1" variant="headline-large">Workspace & Rollout Settings</lustrous-text>
              <lustrous-text variant="body-medium" muted>
                Configure control-plane defaults using native HTML form submission and ElementInternals controls.
              </lustrous-text>
            </lustrous-flex>

            <lustrous-box background="surface-bright" border border-radius="xl" padding="xl" shadow="1">
              <lustrous-flex direction="column" gap="l">
                <lustrous-text heading="2" variant="headline-small">Identity & Primary Region</lustrous-text>

                <lustrous-grid columns="2" mobile-columns="1" gap="l">
                  <lustrous-text-input
                    id="workspace-name"
                    name="workspace"
                    label="Workspace Name"
                    value="Meridian Production"
                    leading-icon="domain"
                    supporting-text="Displayed in audit logs and deployment notifications"
                    .error=${this.workspaceError}
                    validation-state=${this.workspaceError ? "error" : "default"}
                    required
                    @input=${this.handleWorkspaceInput}
                  ></lustrous-text-input>

                  <lustrous-text-input
                    id="alert-email"
                    name="alertEmail"
                    type="email"
                    label="On-Call Alert Email"
                    value="sre-alerts@meridian.example"
                    leading-icon="mail"
                    supporting-text="Receives SLO burn-rate pages and rollout approvals"
                    .error=${this.emailError}
                    validation-state=${this.emailError ? "error" : "default"}
                    required
                    @input=${this.handleEmailInput}
                  ></lustrous-text-input>
                </lustrous-grid>

                <lustrous-select
                  id="primary-region"
                  name="region"
                  label="Primary Control-Plane Region"
                  value="us-east1"
                  supporting-text="State ledger snapshots replicate asynchronously to secondary regions"
                  .options=${REGION_OPTIONS}
                  .error=${this.regionError}
                  validation-state=${this.regionError ? "error" : "default"}
                  required
                  @lustrous-change=${this.handleRegionChange}
                ></lustrous-select>
              </lustrous-flex>
            </lustrous-box>

            <lustrous-box background="surface-bright" border border-radius="xl" padding="xl" shadow="1">
              <lustrous-flex direction="column" gap="l">
                <lustrous-text heading="2" variant="headline-small">Release Governance</lustrous-text>

                <lustrous-radio-group
                  id="release-channel"
                  name="channel"
                  label="Release Channel"
                  value="progressive"
                  supporting-text="Determines canary bake duration and automated verification gates"
                  .error=${this.channelError}
                  required
                  @lustrous-change=${this.handleChannelChange}
                >
                  <lustrous-radio
                    value="rapid"
                    supporting-text="5-minute canary bake; promotes automatically when synthetic probes pass"
                  >
                    Rapid Canary
                  </lustrous-radio>
                  <lustrous-radio
                    value="progressive"
                    supporting-text="30-minute multi-stage bake (10% → 25% → 65% → 100%) with SLO burn-rate guardrails"
                  >
                    Progressive Production
                  </lustrous-radio>
                  <lustrous-radio
                    value="pinned"
                    supporting-text="Manual promotion approval required for every regional cutover"
                  >
                    Pinned Enterprise
                  </lustrous-radio>
                </lustrous-radio-group>

                <lustrous-text-area
                  name="maintenanceNote"
                  label="Change Window Advisory"
                  rows="3"
                  min-rows="3"
                  max-rows="8"
                  maxlength="280"
                  character-count
                  value="Avoid schema migrations during peak European market close (15:30–17:00 UTC)."
                  supporting-text="Shown to engineers inside the deployment confirmation dialog"
                ></lustrous-text-area>
              </lustrous-flex>
            </lustrous-box>

            <lustrous-flex direction="column" gap="s">
              <lustrous-text heading="2" variant="headline-small">Automated Guardrails</lustrous-text>

              <lustrous-segmented-list divider border-radius="xl" label="Automated rollout guardrails">
                <lustrous-segmented-list-item background="surface-bright" padding="l">
                  <lustrous-text block variant="body-medium-emphasized">Automatic Canary Rollback</lustrous-text>
                  <lustrous-text block variant="body-small" muted>
                    Immediately drain canary pods when P95 latency or 5xx burn exceeds SLO thresholds.
                  </lustrous-text>
                  <lustrous-switch
                    slot="action"
                    name="autoRollback"
                    checked
                    aria-label="Automatic Canary Rollback"
                  ></lustrous-switch>
                </lustrous-segmented-list-item>

                <lustrous-segmented-list-item background="surface-bright" padding="l">
                  <lustrous-text block variant="body-medium-emphasized">Require Provenance Attestation</lustrous-text>
                  <lustrous-text block variant="body-small" muted>
                    Block admission of container digests lacking verified SLSA build signatures.
                  </lustrous-text>
                  <lustrous-switch
                    slot="action"
                    name="provenanceLock"
                    checked
                    aria-label="Require Provenance Attestation"
                  ></lustrous-switch>
                </lustrous-segmented-list-item>

                <lustrous-segmented-list-item background="surface-bright" padding="l">
                  <lustrous-text block variant="body-medium-emphasized">Stream Audit Events to SIEM</lustrous-text>
                  <lustrous-text block variant="body-small" muted>
                    Export structured JSON-Lines audit records for every secret and quota mutation.
                  </lustrous-text>
                  <lustrous-switch
                    slot="action"
                    name="siemAudit"
                    aria-label="Stream Audit Events to SIEM"
                  ></lustrous-switch>
                </lustrous-segmented-list-item>
              </lustrous-segmented-list>
            </lustrous-flex>

            <lustrous-box background="surface-bright" border border-radius="xl" padding="xl" shadow="1">
              <lustrous-collapsible-container searchable-when-collapsed>
                <lustrous-flex slot="trigger" align="center" justify="space-between" gap="m">
                  <lustrous-flex direction="column" gap="xs">
                    <lustrous-text heading="2" variant="headline-small">
                      Compliance &amp; Data Residency Reference
                    </lustrous-text>
                    <lustrous-text variant="body-small" muted>
                      Uses <code>hidden="until-found"</code> — press Cmd/Ctrl+F for SLSA, GDPR, or ISO 27001 to
                      auto-expand.
                    </lustrous-text>
                  </lustrous-flex>
                  <lustrous-button type="button" variant="outline" size="s">Details</lustrous-button>
                </lustrous-flex>
                <lustrous-box background="surface-container-low" border border-radius="m" padding="m" margin-top="m">
                  <lustrous-flex direction="column" gap="xs">
                    <lustrous-text variant="body-small">
                      <strong>Build Provenance:</strong> SLSA Level 3 cryptographic attestations verified at admission.
                    </lustrous-text>
                    <lustrous-text variant="body-small">
                      <strong>Regional Residency:</strong> GDPR sovereign ledger snapshots remain pinned inside eu-west1
                      for 90-day audit retention.
                    </lustrous-text>
                    <lustrous-text variant="body-small">
                      <strong>Certifications:</strong> SOC 2 Type II &amp; ISO 27001 continuous control monitoring active.
                    </lustrous-text>
                  </lustrous-flex>
                </lustrous-box>
              </lustrous-collapsible-container>
            </lustrous-box>

            <lustrous-box background="surface-bright" border border-radius="xl" padding="l">
              <lustrous-checkbox
                id="confirm-policy"
                name="confirmPolicy"
                checked
                required
                .error=${this.confirmError}
                supporting-text="Required to persist changes to production clusters"
                @lustrous-change=${this.handleConfirmChange}
              >
                I confirm these governance policies comply with regional data-residency requirements
              </lustrous-checkbox>
            </lustrous-box>

            <lustrous-flex align="center" justify="space-between" wrap="wrap" gap="m">
              <div class="status-row" role="status" aria-live="polite">
                ${this.statusAnnouncement
                  ? html`<lustrous-text variant="body-small" tone="primary">${this.statusAnnouncement}</lustrous-text>`
                  : nothing}
              </div>

              <lustrous-flex align="center" wrap="wrap" gap="s">
                <lustrous-button type="reset" variant="outline">Reset Defaults</lustrous-button>
                <lustrous-button type="submit" variant="accent" icon="check">Save Configuration</lustrous-button>
              </lustrous-flex>
            </lustrous-flex>
          </lustrous-flex>
        </form>
      </lustrous-box>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "meridian-settings-page": MeridianSettingsPage;
  }
}
