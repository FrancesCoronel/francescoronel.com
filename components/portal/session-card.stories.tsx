import type { Meta, StoryObj } from "@storybook/react-vite";
import { SessionCard } from "./session-card";
import { MOCK_NOTES, mockSessions } from "@/lib/portal-mock";

const sessions = mockSessions(Date.UTC(2026, 11, 1));
const upcoming = sessions.find((s) => s.status === "upcoming") ?? sessions[0];
const past = sessions.find((s) => s.status === "past") ?? sessions[0];

const meta: Meta<typeof SessionCard> = {
  title: "Portal/SessionCard",
  component: SessionCard,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <ul className="max-w-xl bg-surface-muted p-4">
        <Story />
      </ul>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SessionCard>;

export const Upcoming: Story = { args: { session: upcoming } };
export const PastWithNotes: Story = { args: { session: past, notes: MOCK_NOTES[past.uid] } };
export const Dark: Story = { args: { session: past, notes: MOCK_NOTES[past.uid] }, globals: { darkMode: "dark" } };
