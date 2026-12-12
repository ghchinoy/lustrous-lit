import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../lustrous-box/lustrous-box.js";
import "../lustrous-flex/lustrous-flex.js";
import "../lustrous-text/lustrous-text.js";
import "./lustrous-background-glow.js";

const meta: Meta = {
  title: "Components/BackgroundGlow",
  component: "lustrous-background-glow",
  tags: ["skip-visual"],
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

const hero = (variant: string, tint = "accent") => html`<lustrous-box position="relative" height="420" overflow="hidden" background="surface">
  <lustrous-background-glow variant=${variant} tint=${tint} animated="false"></lustrous-background-glow>
  <lustrous-flex position="relative" direction="column" align="center" justify="center" height="full" gap="s">
    <lustrous-text variant="display-small" heading="1">Hello, Sam</lustrous-text>
    <lustrous-text muted>How can I help today?</lustrous-text>
  </lustrous-flex>
</lustrous-box>`;

export const Radial: Story = { render: () => hero("radial") };
export const Linear: Story = { render: () => hero("linear") };
export const Masked: Story = { render: () => hero("masked") };
export const Tertiary: Story = { render: () => hero("radial", "tertiary") };
export const Neutral: Story = { render: () => hero("radial", "neutral") };
