import type { Meta, StoryObj } from "@storybook/react-vite";
import { YearScrubber } from "./year-scrubber";

const years = [
  { year: "2026", count: 41 },
  { year: "2025", count: 38 },
  { year: "2024", count: 22 },
  { year: "2023", count: 19 },
  { year: "2022", count: 27 },
  { year: "2021", count: 33 },
  { year: "2020", count: 46 },
  { year: "2019", count: 58 },
  { year: "2018", count: 64 },
  { year: "2017", count: 71 },
  { year: "2016", count: 89 },
  { year: "2015", count: 92 },
  { year: "2014", count: 61 },
  { year: "2013", count: 1 },
];

const meta: Meta<typeof YearScrubber> = {
  title: "UI/YearScrubber",
  component: YearScrubber,
  parameters: { layout: "padded" },
  args: { years, activeYear: "2026", onJump: () => {} },
  decorators: [
    (Story) => (
      <div className="bg-surface-muted px-6 py-4">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof YearScrubber>;

/** The /posts archive, newest year active */
export const Default: Story = {};

/** After jumping to an older year, scrolled into view */
export const OlderYear: Story = { args: { activeYear: "2016" } };

/** Phone width: the row scrolls sideways */
export const Phone: Story = {
  args: { activeYear: "2015" },
  parameters: { viewport: { defaultViewport: "mobile1" } },
  decorators: [(Story) => <div style={{ maxWidth: 390 }}><Story /></div>],
};

export const Dark: Story = { globals: { darkMode: "dark" } };

export const PhoneDark: Story = { ...Phone, globals: { darkMode: "dark" } };
