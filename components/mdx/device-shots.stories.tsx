import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ComponentType, ReactNode } from "react";
import { mdxComponents } from "./mdx-components";

// Rendered through the MDX map, the way a post renders it
const DeviceShots = mdxComponents.DeviceShots as ComponentType<{
  label?: string;
  children: ReactNode;
}>;
const P = mdxComponents.p as ComponentType<{ children: ReactNode }>;
const Img = mdxComponents.img as ComponentType<{ src: string; alt: string }>;

const BLOB =
  "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/projects/slack-for-good/";

const shots = [
  {
    src: `${BLOB}slack-for-good-2019-desktop-initiatives-k0dnaCtWqY7GMY7JbSEPiOrEg9PBge.jpg`,
    alt: "Top half of the page on desktop",
  },
  {
    src: `${BLOB}slack-for-good-2019-phone-intro-f4vXGXyCvhJv9puRH0J9guA3mCCMuO.jpg`,
    alt: "Top half of the page on a phone",
  },
  {
    src: `${BLOB}slack-for-good-2019-desktop-giving-tvUVwJUaQHpTB2v9OQ4lQOsOJ8ZtnJ.jpg`,
    alt: "Lower half of the page on desktop",
  },
  {
    src: `${BLOB}slack-for-good-2019-phone-giving-m33U7EoQmLlYffhzSAvfMWbGY1qLRC.jpg`,
    alt: "Lower half of the page on a phone",
  },
];

function Shots({ count }: { count: number }) {
  return (
    <DeviceShots label="Slack for Good page in 2019">
      {shots.slice(0, count).map((shot) => (
        <P key={shot.src}>
          <Img {...shot} />
        </P>
      ))}
    </DeviceShots>
  );
}

const meta: Meta<typeof Shots> = {
  title: "MDX/DeviceShots",
  component: Shots,
  parameters: { layout: "padded" },
  args: { count: 4 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Shots>;

/** A tall page split into two rows: desktop left, phone right */
export const Default: Story = {};

/** One screen of a page */
export const OneRow: Story = { args: { count: 2 } };

/** Phone width: still side by side */
export const Phone: Story = {
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 342 }}>
        <Story />
      </div>
    ),
  ],
};

export const Dark: Story = { globals: { darkMode: "dark" } };
