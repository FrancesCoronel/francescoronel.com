import type { Meta, StoryObj } from "@storybook/react-vite";
import { EggClose } from "./egg-close";

const meta: Meta<typeof EggClose> = {
  title: "UI/Eggs/EggClose",
  component: EggClose,
  args: { label: "Close", close: () => {} },
  decorators: [
    (Story) => (
      <div className="relative m-4 h-24 w-48 rounded-xl border border-line bg-surface-raised">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof EggClose>;

export const Default: Story = {};
export const Dark: Story = { globals: { darkMode: "dark" } };
