import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../lustrous-badge/lustrous-badge.js";
import "../lustrous-box/lustrous-box.js";
import "../lustrous-flex/lustrous-flex.js";
import "../lustrous-icon/lustrous-icon.js";
import "../lustrous-text/lustrous-text.js";
import "./lustrous-dialog.js";

const meta: Meta = {
  title: "Overlays/Dialog",
  component: "lustrous-dialog",
  parameters: { layout: "fullscreen" },
};
export default meta;

export const Modal: StoryObj = {
  render: () => html`
    <div style="height: 420px; padding: 32px;">
      <lustrous-dialog
        modal
        open
        dismissible
        heading="Archive workspace?"
        primary-action="Archive"
        secondary-action="Cancel"
      >
        <lustrous-text muted block>
          Archived workspaces become read-only and can be restored by an administrator at any time.
        </lustrous-text>
      </lustrous-dialog>
    </div>
  `,
};

export const InlineCard: StoryObj = {
  render: () => html`
    <div style="padding: 32px;">
      <lustrous-dialog size="s" heading="Session expiring" primary-action="Extend session">
        <lustrous-text muted block>Your session will lock in 2 minutes due to inactivity.</lustrous-text>
      </lustrous-dialog>
    </div>
  `,
};

export const HeaderBanner: StoryObj = {
  render: () => html`
    <lustrous-box padding="2xl">
      <lustrous-dialog
        heading="Allow extension access?"
        primary-action="Allow"
        secondary-action="Cancel"
        dismissible
      >
        <lustrous-flex slot="header-banner" align="center" gap="s">
          <lustrous-icon name="autoAwesome" size="l"></lustrous-icon>
          <lustrous-badge>Connector</lustrous-badge>
        </lustrous-flex>
        <lustrous-text muted block>
          This connector can read selected workspace files on your behalf.
        </lustrous-text>
      </lustrous-dialog>
    </lustrous-box>
  `,
};
