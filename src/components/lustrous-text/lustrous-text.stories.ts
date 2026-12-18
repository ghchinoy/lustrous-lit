import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../lustrous-flex/lustrous-flex.js";
import "./lustrous-text.js";

const meta: Meta = {
  title: "Primitives/Text",
  component: "lustrous-text",
};
export default meta;

export const Scale: StoryObj = {
  render: () => html`
    <div style="display: flex; flex-direction: column; gap: 10px;">
      <lustrous-text variant="overline" muted block>Lustrous Typography</lustrous-text>
      <lustrous-text variant="display-small" heading="1">Architectural Clarity</lustrous-text>
      <lustrous-text variant="lead" block>Clean proportions, variable font axes, and WCAG AA contrast.</lustrous-text>
      <lustrous-text variant="body-medium" block>Body medium (15px / 22px) is the default UI text variant.</lustrous-text>
      <lustrous-text variant="code" block>const theme = "lustrous";</lustrous-text>
    </div>
  `,
};

export const Shimmer: StoryObj = {
  tags: ["skip-visual"],
  render: () => html`
    <lustrous-flex direction="column" gap="xs">
      <lustrous-text shimmer variant="body-medium">Thinking through your request…</lustrous-text>
      <lustrous-text shimmer muted variant="body-small">Searching sources…</lustrous-text>
    </lustrous-flex>
  `,
};

export const Headings: StoryObj = {
  tags: ["skip-visual"],
  render: () => html`
    <main>
      <lustrous-flex direction="column" gap="s">
        <lustrous-text variant="display-small" heading="1">Document Title</lustrous-text>
        <section aria-labelledby="section-overview-heading">
          <lustrous-text id="section-overview-heading" variant="headline-medium" heading="2">Overview</lustrous-text>
          <lustrous-text variant="headline-small" heading="3">Subtopic</lustrous-text>
          <lustrous-text variant="body-large-emphasized" heading="4">Detail Group</lustrous-text>
          <lustrous-text variant="body-medium-emphasized" heading="5">Nested Item</lustrous-text>
          <lustrous-text variant="body-small-emphasized" heading="6">Footnote Group</lustrous-text>
        </section>
      </lustrous-flex>
    </main>
  `,
};
