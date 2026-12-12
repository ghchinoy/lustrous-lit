import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../lustrous-button/lustrous-button.js";
import "../lustrous-flex/lustrous-flex.js";
import "../lustrous-text/lustrous-text.js";
import "./lustrous-live-region.js";
import type { LustrousLiveRegion } from "./lustrous-live-region.js";

const meta: Meta = {
  title: "Components/LiveRegion",
  component: "lustrous-live-region",
  tags: ["skip-visual"],
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: () => {
    let count = 0;
    const announce = (e: Event) => {
      const root = (e.currentTarget as HTMLElement).closest("lustrous-flex")!;
      const region = root.querySelector<LustrousLiveRegion>("lustrous-live-region")!;
      const log = root.querySelector<HTMLElement>("[data-log]")!;
      count += 1;
      region.announcementKey = String(count);
      region.message = "Changes saved";
      log.textContent = `Queued announcement #${count}: "Changes saved"`;
    };
    const onClear = (e: Event) => {
      const region = e.currentTarget as LustrousLiveRegion;
      region.message = "";
      const log = region.closest("lustrous-flex")!.querySelector<HTMLElement>("[data-log]")!;
      log.textContent = "Announcement cleared (lustrous-clear fired).";
    };
    return html`<lustrous-flex direction="column" gap="s" align="start">
      <lustrous-button variant="tonal" size="s" @click=${announce}>Announce "Changes saved"</lustrous-button>
      <lustrous-text muted variant="body-small" data-log>Press the button to queue a polite live-region announcement.</lustrous-text>
      <lustrous-live-region clear-after-ms="4000" @lustrous-clear=${onClear}></lustrous-live-region>
    </lustrous-flex>`;
  },
};

export const StatusRole: Story = {
  render: () => html`<lustrous-flex direction="column" gap="s" align="start">
    <lustrous-text muted variant="body-small">Always-mounted status live region (region-role="status").</lustrous-text>
    <lustrous-live-region region-role="status" message="Thinking…"></lustrous-live-region>
  </lustrous-flex>`,
};
