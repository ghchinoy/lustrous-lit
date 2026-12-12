import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import "../lustrous-flex/lustrous-flex.js";
import "./lustrous-elicitation.js";

const meta: Meta = {
  title: "Components/Elicitation",
  component: "lustrous-elicitation",
  tags: ["skip-visual"],
};
export default meta;
type Story = StoryObj;

export const Variants: Story = {
  tags: ["skip-visual"],
  render: () => html`
    <lustrous-flex direction="column" gap="2xl" width="720">
      <lustrous-elicitation
        variant="single"
        heading="Want a shorter version?"
        button-text="Summarize this"
      ></lustrous-elicitation>
      <lustrous-elicitation
        variant="binary"
        heading="Which tone fits best?"
        .items=${[{ label: "Formal and concise" }, { label: "Friendly and warm" }]}
      ></lustrous-elicitation>
      <lustrous-elicitation
        variant="multiple"
        heading="What would you like to do next?"
        .items=${[
          { label: "Draft an email" },
          { label: "Make a plan", icon: "note" },
          { label: "Find sources", icon: "search" },
        ]}
      ></lustrous-elicitation>
    </lustrous-flex>
  `,
};
