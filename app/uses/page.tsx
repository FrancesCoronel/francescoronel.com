import type { Metadata } from "next";
import Image from "next/image";
import { buildMetadata } from "@/lib/metadata";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { SectionHeader } from "@/components/ui/section-header";

export const metadata: Metadata = buildMetadata({
  title: "Uses",
  description:
    "Apps, terminal setup, and dotfiles that Frances Coronel uses every day.",
  path: "/uses",
});

const DOTFILES_URL = "https://github.com/FrancesCoronel/dotfiles";

type Tool = {
  name: string;
  description: string;
  url: string;
  image: string;
};

const tools: { category: string; items: Tool[] }[] = [
  {
    category: "Development",
    items: [
      {
        name: "Zed",
        description:
          "Fast, native code editor with AI built in. It replaced VS Code as my everyday editor",
        url: "https://zed.dev",
        image: "/images/tools/zed.png",
      },
      {
        name: "Warp",
        description:
          "Modern terminal with AI command search, block-based output, and collaborative workflows",
        url: "https://app.warp.dev/referral/NPZPRR",
        image: "/images/tools/warp.png",
      },
      {
        name: "GitHub CLI",
        description:
          "Command-line interface for GitHub: PRs, issues, actions, and code review without leaving the terminal",
        url: "https://cli.github.com",
        image: "/images/tools/github.png",
      },
      {
        name: "1Password",
        description:
          "Password manager and secure vault for credentials, API keys, SSH keys, and two-factor authentication codes",
        url: "https://1password.com",
        image: "/images/tools/1password.png",
      },
    ],
  },
  {
    category: "Communication",
    items: [
      {
        name: "Slack",
        description:
          "Primary communication platform for team collaboration and messaging",
        url: "https://slack.com",
        image: "/images/tools/slack.png",
      },
      {
        name: "Beeper",
        description:
          "One inbox for every chat app, so WhatsApp, iMessage, LinkedIn and the rest live in one place",
        url: "https://www.beeper.com",
        image: "/images/tools/beeper.png",
      },
      {
        name: "Wispr Flow",
        description:
          "AI voice dictation. Speak naturally and it transcribes directly into any text field with smart punctuation and formatting",
        url: "https://wisprflow.ai/r?FRANCES44",
        image: "/images/tools/wispr-flow.png",
      },
      {
        name: "Otter.ai",
        description:
          "AI meeting transcription and note-taking. Captures conversations, generates summaries, and syncs with calendar for automatic recording",
        url: "https://otter.ai/referrals/W00U2MB8",
        image: "/images/tools/otter.png",
      },
      {
        name: "Resend",
        description:
          "Email API behind my newsletter: double opt-in signups, subscriber segments, and broadcasts drafted from each new post",
        url: "https://resend.com",
        image: "/images/tools/resend.png",
      },
    ],
  },
  {
    category: "Finance",
    items: [
      {
        name: "Monarch",
        description:
          "Personal finance dashboard for budgets, net worth tracking, transactions, and goals across all accounts in one place",
        url: "https://monarch.com/referral/9djuitvqmq?r_source=copy",
        image: "/images/tools/monarch.png",
      },
    ],
  },
  {
    category: "Storage & Cloud",
    items: [
      {
        name: "Google One AI Pro",
        description:
          "2TB Google storage plus access to Gemini Advanced, Google AI features, and premium benefits across Google apps",
        url: "https://one.google.com/about/ai-premium",
        image: "/images/tools/google-one.png",
      },
    ],
  },
  {
    category: "Productivity",
    items: [
      {
        name: "Claude",
        description:
          "AI coding assistant powering my entire development workflow: code generation, reviews, debugging, and Slack communication",
        url: "https://claude.ai",
        image: "/images/tools/claude.png",
      },
      {
        name: "Obsidian",
        description:
          "Local Markdown notes that link together into a personal knowledge base",
        url: "https://obsidian.md",
        image: "/images/tools/obsidian.jpg",
      },
      {
        name: "Todoist",
        description:
          "Task manager for everything outside of work tickets, from errands to talk prep",
        url: "https://todoist.com",
        image: "/images/tools/todoist.png",
      },
      {
        name: "Reclaim.ai",
        description:
          "AI-powered calendar management that auto-schedules habits, tasks, and focus time around meetings",
        url: "https://reclaim.ai",
        image: "/images/tools/reclaim.png",
      },
      {
        name: "Raycast",
        description:
          "Blazing fast launcher on Cmd+Space in place of Spotlight, with extensions for clipboard history, snippets, window management, and app switching",
        url: "https://raycast.com/?via=frances",
        image: "/images/tools/raycast.png",
      },
      {
        name: "BetterSnapTool",
        description:
          "Window snapping and management. Drag windows to screen edges for instant resizing and tiling",
        url: "https://folivora.ai/bettersnaptool",
        image: "/images/tools/bettersnaptool.png",
      },
      {
        name: "Itsycal",
        description:
          "Tiny menu bar calendar for a quick glance at upcoming events without opening Calendar.app",
        url: "https://www.mowglii.com/itsycal/",
        image: "/images/tools/itsycal.png",
      },
      {
        name: "Irvue",
        description:
          "Automatic wallpaper changer that pulls stunning photos from Unsplash and refreshes your desktop on a schedule",
        url: "https://apps.apple.com/us/app/irvue/id1039633667",
        image: "/images/tools/irvue.png",
      },
      {
        name: "Aerial",
        description:
          "Screensaver that plays Apple TV aerial footage, with a different view on each monitor",
        url: "https://aerialscreensaver.github.io",
        image: "/images/tools/aerial.png",
      },
      {
        name: "CleanMyMac",
        description:
          "Mac maintenance and optimization tool for removing junk files, managing startup apps, and monitoring system health",
        url: "https://cleanmymac.com",
        image: "/images/tools/cleanmymac.png",
      },
    ],
  },
  {
    category: "Health",
    items: [
      {
        name: "Healthier",
        description:
          "Simple macOS habit tracker for building and maintaining daily routines. Minimal UI, lives in the menu bar",
        url: "https://healthier.app",
        image: "/images/tools/healthier.png",
      },
    ],
  },
  {
    category: "Creative",
    items: [
      {
        name: "Figma",
        description:
          "Collaborative design tool for UI/UX, prototyping, and visual design, also used via MCP server for design-to-code workflows",
        url: "https://figma.com",
        image: "/images/tools/figma.png",
      },
      {
        name: "Gamma",
        description:
          "AI-powered presentation tool that generates polished slide decks, documents, and webpages from a prompt",
        url: "https://gamma.app/signup?r=sju5yt6zzlxq9ms",
        image: "/images/tools/gamma.jpg",
      },
      {
        name: "Screen Studio",
        description:
          "Professional screen recording with automatic zoom, cursor highlights, and background blur for polished demos and talks",
        url: "https://screen.studio",
        image: "/images/tools/screen-studio.png",
      },
    ],
  },
];

const shellSetup: Tool[] = [
  {
    name: "Homebrew",
    description:
      "Installs every app and command-line tool on this page, so a new Mac is one bootstrap script away",
    url: "https://brew.sh",
    image: "/images/tools/homebrew.png",
  },
  {
    name: "Zsh + Oh My Zsh",
    description:
      "My shell, with autosuggestions and syntax highlighting turned on",
    url: "https://ohmyz.sh",
    image: "/images/tools/ohmyzsh.png",
  },
  {
    name: "Starship",
    description:
      "Fast prompt in powerline segments showing the folder, git branch and status, language versions, and how long the last command took",
    url: "https://starship.rs",
    image: "/images/tools/starship.png",
  },
  {
    name: "eza",
    description:
      "A friendlier ls, with icons and folders listed first",
    url: "https://eza.rocks",
    image: "/images/tools/eza.png",
  },
  {
    name: "WakaTime",
    description:
      "Tracks time spent coding across editors and the terminal",
    url: "https://wakatime.com",
    image: "/images/tools/wakatime.png",
  },
  {
    name: "MesloLGS Nerd Font",
    description:
      "Terminal font with the icons Starship and eza need, alongside Hack and Roboto Mono",
    url: "https://github.com/ryanoasis/nerd-fonts",
    image: "/images/tools/nerd-fonts.png",
  },
];

function ToolCard({ item }: { item: Tool }) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex cursor-pointer items-start gap-4 rounded-2xl border border-line bg-surface-raised p-5 transition-all hover:border-horchata-400 hover:shadow-lg dark:hover:border-navy-500"
    >
      <Image
        src={item.image}
        alt={item.name}
        width={32}
        height={32}
        className="mt-0.5 h-8 w-8 flex-shrink-0 rounded-lg object-contain"
      />
      <div className="flex-1">
        <p className="font-bold text-navy-900 group-hover:text-horchata-700 dark:text-horchata-100">
          {item.name}
        </p>
        <p className="mt-1 text-sm text-navy-600 dark:text-white/70">
          {item.description}
        </p>
      </div>
      <svg
        className="mt-1 h-4 w-4 flex-shrink-0 text-horchata-400 group-hover:text-horchata-700 dark:text-navy-500 dark:group-hover:text-horchata-300"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 17L17 7M17 7H7M17 7v10" />
      </svg>
    </a>
  );
}

export default function UsesPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-horchata-50 py-16 dark:bg-navy-900">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
            Setup
          </p>
          <h1 className="mt-2 text-2xl font-bold text-navy-900 dark:text-horchata-100 sm:text-3xl md:text-4xl lg:text-5xl">
            What I Use 🛠️
          </h1>
          <p className="mt-4 max-w-2xl text-base text-navy-600 dark:text-white/70 sm:text-lg">
            The apps and terminal setup behind my everyday work.
          </p>
        </div>
      </section>

      {/* Tools by Category */}
      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Software" title="Tools & Apps 🧰" />
          <div className="mt-10 space-y-12">
            {tools.map((group) => (
              <div key={group.category}>
                <h3 className="text-xl font-bold text-navy-900 dark:text-horchata-100">
                  {group.category}
                </h3>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {group.items.map((item) => (
                    <ToolCard key={item.name} item={item} />
                  ))}
                </div>
              </div>
            ))}
            <div>
              <h3 className="text-xl font-bold text-navy-900 dark:text-horchata-100">
                Terminal & Shell
              </h3>
              <p className="mt-2 max-w-2xl text-sm text-navy-600 dark:text-white/70">
                My Mac setup lives in a public dotfiles repo: a bootstrap
                script that installs my apps, shell, prompt, fonts, and macOS
                settings in one go.{" "}
                <a
                  href={DOTFILES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-horchata-700 hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-200"
                >
                  View my dotfiles →
                </a>
              </p>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {shellSetup.map((item) => (
                  <ToolCard key={item.name} item={item} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ConnectCTA variant="hire" />
    </>
  );
}
