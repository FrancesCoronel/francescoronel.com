import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import type { Heading } from "@/lib/extract-headings";
import { ContentsSheet } from "./contents-sheet";

const headings: Heading[] = [
  { id: "why-i-started", text: "Why I started 🌱", level: 2 },
  { id: "the-setup", text: "The setup", level: 2 },
  { id: "tools", text: "Tools I use 🛠️", level: 3 },
  { id: "what-broke", text: "What broke along the way", level: 2 },
  { id: "what-i-learned", text: "What I learned", level: 2 },
  { id: "whats-next", text: "What's next ✨", level: 2 },
];

/**
 * Phone table of contents for posts. Below the xl breakpoint the "On this page"
 * rail is hidden, so a floating Contents button opens this bottom sheet instead.
 * Use a phone viewport to see it; it's hidden at xl and up.
 */
const meta: Meta<typeof ContentsSheet> = {
  title: "UI/ContentsSheet",
  component: ContentsSheet,
  args: { headings, initiallyVisible: true },
  parameters: {
    layout: "fullscreen",
    viewport: { defaultViewport: "mobile1" },
  },
  decorators: [
    (Story) => (
      <div style={{ minHeight: 600 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ContentsSheet>;

/** The closed state: the floating Contents button. */
export const Button: Story = {};

/** The sheet open, after tapping the button. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Contents" }));
    await expect(canvas.getByRole("dialog", { name: /On this page/ })).toBeVisible();
  },
};

/** The open sheet in dark mode. */
export const OpenDark: Story = {
  ...Open,
  globals: { darkMode: "dark" },
};
