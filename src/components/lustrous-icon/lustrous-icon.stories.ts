import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "./lustrous-icon.js";
import { LUSTROUS_FILLED_ICON_NAMES } from "./lustrous-icon.js";

const meta: Meta = {
  title: "Components/Icon",
  component: "lustrous-icon",
};
export default meta;

export const SizesAndTones: StoryObj = {
  render: () => html`
    <div style="display: flex; align-items: center; gap: 16px;">
      <lustrous-icon name="bolt" size="xs"></lustrous-icon>
      <lustrous-icon name="bolt" size="s"></lustrous-icon>
      <lustrous-icon name="bolt" size="m" tone="primary"></lustrous-icon>
      <lustrous-icon name="checkCircle" size="l" tone="positive"></lustrous-icon>
      <lustrous-icon name="warning" size="xl" tone="warning"></lustrous-icon>
      <lustrous-icon name="error" size="l" tone="error"></lustrous-icon>
    </div>
  `,
};

export const FilledVariants: StoryObj = {
  tags: ["skip-visual"],
  render: () => html`
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 16px;">
      ${[...LUSTROUS_FILLED_ICON_NAMES].map(
        (name) => html`
          <div style="display: inline-flex; align-items: center; gap: 6px;">
            <lustrous-icon name=${name} size="m"></lustrous-icon>
            <lustrous-icon name=${name} size="m" filled tone="primary"></lustrous-icon>
          </div>
        `,
      )}
    </div>
  `,
};

export const DirectionalAndInlineEnd: StoryObj = {
  tags: ["skip-visual"],
  render: () => html`
    <div style="display: flex; flex-direction: column; gap: 12px;">
      <div dir="ltr" style="display: flex; align-items: center; gap: 16px;">
        <span>LTR:</span>
        <lustrous-icon name="sideNav" size="m"></lustrous-icon>
        <lustrous-icon name="collapseEnd" size="m"></lustrous-icon>
        <lustrous-icon name="formatListBulleted" size="m"></lustrous-icon>
        <lustrous-icon name="formatListNumbered" size="m"></lustrous-icon>
      </div>
      <div dir="rtl" style="display: flex; align-items: center; gap: 16px;">
        <span>RTL:</span>
        <lustrous-icon name="sideNav" size="m"></lustrous-icon>
        <lustrous-icon name="collapseEnd" size="m"></lustrous-icon>
        <lustrous-icon name="formatListBulleted" size="m"></lustrous-icon>
        <lustrous-icon name="formatListNumbered" size="m"></lustrous-icon>
      </div>
    </div>
  `,
};
