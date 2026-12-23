import type { Meta, StoryObj } from "@storybook/react-vite";
import { VideoEmbed } from "./video-embed";

const meta: Meta<typeof VideoEmbed> = {
  title: "UI/VideoEmbed",
  component: VideoEmbed,
  args: {
    youtubeId: "3Qyd9cIuULA",
    title: "How a personal AI productivity hack became Slack's internal tool",
    poster: "/images/speaking/github-universe-2026.jpeg",
    posterAlt: "Frances speaking on stage at GitHub Universe 2026",
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof VideoEmbed>;

/** Poster with a play button. Pressing it loads the YouTube player. */
export const Default: Story = {};

/** Same in dark mode: the play button switches to the light brick tint. */
export const Dark: Story = {
  globals: { darkMode: "dark" },
};
