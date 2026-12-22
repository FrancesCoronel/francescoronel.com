/* eslint-disable @next/next/no-img-element */
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Lightbox } from "./lightbox";

/**
 * Wraps a post body. Tap a photo to open the viewer, then use the arrows, the arrow
 * keys or, on a touch screen, swipe left or right to move and swipe down to close.
 */
const meta: Meta<typeof Lightbox> = {
  title: "UI/Lightbox",
  component: Lightbox,
  parameters: { layout: "padded" },
  args: {
    className: "prose max-w-xl text-ink dark:prose-invert",
    children: (
      <>
        <p>Tap a photo to open it. In the viewer, swipe sideways to move between photos and swipe down to close.</p>
        <img src="/images/assets/speaking-hero-image.webp" alt="Frances speaking on stage" />
        <img src="/images/assets/mentoring-cta.webp" alt="A mentoring call on a laptop" />
        <img src="/images/assets/newsletter-cta.webp" alt="Newsletter illustration" />
      </>
    ),
  },
};

export default meta;
type Story = StoryObj<typeof Lightbox>;

export const Default: Story = {};

export const Dark: Story = {
  globals: { darkMode: "dark" },
};
