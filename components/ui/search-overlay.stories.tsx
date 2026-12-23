import type { Meta, StoryObj } from "@storybook/react-vite";
import SearchOverlay from "./search-overlay";

// Storybook has no Pagefind index, so the overlay shows its "production build" note
const meta: Meta<typeof SearchOverlay> = {
  title: "UI/SearchOverlay",
  component: SearchOverlay,
  args: { onClose: () => {} },
};

export default meta;
type Story = StoryObj<typeof SearchOverlay>;

export const Default: Story = {};
export const Dark: Story = { globals: { darkMode: "dark" } };
