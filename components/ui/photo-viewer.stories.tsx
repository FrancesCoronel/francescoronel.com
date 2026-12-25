import type { Meta, StoryObj } from "@storybook/react-vite";
import PhotoViewer from "./photo-viewer";

/** The full-screen viewer a Lightbox opens when a photo in a post is tapped. */
const meta: Meta<typeof PhotoViewer> = {
  title: "UI/PhotoViewer",
  component: PhotoViewer,
  parameters: { layout: "fullscreen" },
  args: {
    index: 0,
    onClose: () => {},
    images: [
      { src: "/images/assets/speaking-hero-image.webp", alt: "Frances speaking on stage" },
      { src: "/images/assets/mentoring-cta.webp", alt: "A mentoring call on a laptop" },
    ],
  },
};

export default meta;
type Story = StoryObj<typeof PhotoViewer>;

export const Default: Story = {};
export const Dark: Story = { globals: { darkMode: "dark" } };
