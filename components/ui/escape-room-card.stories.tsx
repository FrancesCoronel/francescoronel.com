import type { Meta, StoryObj } from "@storybook/react-vite";
import { EscapeRoomCard } from "./escape-room-card";
import type { EscapeRoom } from "@/lib/escape-rooms";

const escaped: EscapeRoom = {
  name: "Fair Game",
  venue: "Red Door Escape Room",
  city: "Concord",
  state: "CA",
  date: "2025-10",
  result: "escaped",
  emoji: "🎲",
};

const soClose: EscapeRoom = {
  name: "The Kidnapping",
  venue: "Breakout Games",
  city: "Virginia Beach",
  state: "VA",
  date: "2023-02",
  result: "so-close",
  emoji: "🕵🏽",
};

const longName: EscapeRoom = {
  name: "The Magical Miscalculation",
  venue: "Curtain Calls Xscape",
  city: "Norfolk",
  state: "VA",
  date: "2026-06",
  result: "escaped",
  emoji: "🪄",
  note: "A wizard school herbology classroom",
};

const meta: Meta<typeof EscapeRoomCard> = {
  title: "UI/EscapeRoomCard",
  component: EscapeRoomCard,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <ul className="grid max-w-[22rem] grid-cols-2 gap-3 bg-surface-muted p-4">
        <Story />
      </ul>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof EscapeRoomCard>;

export const Escaped: Story = { args: { room: escaped, index: 0 } };
export const SoClose: Story = { args: { room: soClose, index: 1 } };
export const LongNameWithNote: Story = { args: { room: longName, index: 0 } };
export const Dark: Story = {
  args: { room: longName, index: 1 },
  globals: { darkMode: "dark" },
};
