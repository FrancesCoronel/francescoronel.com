import type { Meta, StoryObj } from "@storybook/react-vite";
import { IdeasBoard } from "./ideas-board";
import ideas from "@/content/ideas.json";
import type { Idea } from "@/lib/ideas";

const meta: Meta<typeof IdeasBoard> = {
  title: "UI/IdeasBoard",
  component: IdeasBoard,
  args: { ideas: (ideas as Idea[]).slice(0, 6) },
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof IdeasBoard>;

export const Default: Story = {};
export const Dark: Story = { globals: { darkMode: "dark" } };
