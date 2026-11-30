import type { Metadata } from "next";
import { buildMetadata } from "@/lib/metadata";
import Image from "next/image";
import { ConnectCTA } from "@/components/sections/connect-cta";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LogoImage } from "@/components/ui/logo-image";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { TableOfContents } from "@/components/ui/table-of-contents";
import type { Heading } from "@/lib/extract-headings";

export const metadata: Metadata = buildMetadata({
  title: "Design System",
  description:
    "Design tokens, colors, typography, and component reference for francescoronel.com.",
  path: "/design-system",
});

// Keep in sync with @theme in app/globals.css
const navyColors = [
  { name: "navy-50", hex: "#f1f4f5" },
  { name: "navy-100", hex: "#e1e7ea" },
  { name: "navy-200", hex: "#c3d0d5" },
  { name: "navy-300", hex: "#9db3bb" },
  { name: "navy-400", hex: "#7897a1" },
  { name: "navy-500", hex: "#557880" },
  { name: "navy-600", hex: "#415c63" },
  { name: "navy-700", hex: "#344a50" },
  { name: "navy-800", hex: "#2b3e43" },
  { name: "navy-900", hex: "#253137" },
  { name: "navy-950", hex: "#182126" },
];

const horchatColors = [
  { name: "horchata-50", hex: "#f9f5f3" },
  { name: "horchata-100", hex: "#f0ebe9" },
  { name: "horchata-200", hex: "#e8e1de" },
  { name: "horchata-300", hex: "#e1d7d3" },
  { name: "horchata-400", hex: "#dacec8" },
  { name: "horchata-500", hex: "#c7b8b1" },
  { name: "horchata-600", hex: "#b8352d" },
  { name: "horchata-700", hex: "#9e2b25" },
  { name: "horchata-800", hex: "#7a1e1a" },
  { name: "horchata-900", hex: "#591512" },
  { name: "horchata-950", hex: "#38090a" },
];

// Named aliases for the accent (keep in sync with @theme and .dark in app/globals.css)
const accentColors = [
  { name: "accent", hex: "#9e2b25" },
  { name: "accent-dark", hex: "#7a1e1a" },
  { name: "accent-light", hex: "#e5534b" },
  { name: "accent-pale", hex: "#ee6a62" },
];

// Dark mode remaps these steps to graphite (keep in sync with .dark in app/globals.css)
const darkModeColors = [
  { name: "navy-300", hex: "#8a8f98" },
  { name: "navy-400", hex: "#6b7079" },
  { name: "navy-500", hex: "#4b4f56" },
  { name: "navy-600", hex: "#34373c" },
  { name: "navy-700", hex: "#26282c" },
  { name: "navy-800", hex: "#18191c" },
  { name: "navy-900", hex: "#0f1012" },
  { name: "navy-950", hex: "#08090a" },
  { name: "horchata-100", hex: "#f4f5f6" },
  { name: "horchata-200", hex: "#e2e4e7" },
  { name: "horchata-300", hex: "#b8bcc3" },
  { name: "horchata-400", hex: "#c9cdd3" },
  { name: "horchata-500", hex: "#9a9fa8" },
  { name: "accent-light", hex: "#e5534b" },
  { name: "brand-fill", hex: "#c2362e" },
];

// Semantic colors flip with the theme, so each swatch is drawn with the live token
const semanticColors = [
  { name: "surface", swatch: "bg-surface", light: "horchata-50", dark: "graphite #0f1012", usage: "Page background" },
  { name: "surface-muted", swatch: "bg-surface-muted", light: "horchata-100", dark: "graphite #08090a", usage: "Alternating sections" },
  { name: "surface-raised", swatch: "bg-surface-raised", light: "white", dark: "graphite #18191c", usage: "Cards" },
  { name: "ink", swatch: "bg-ink", light: "navy-900", dark: "#f4f5f6", usage: "Headings and body text" },
  { name: "ink-muted", swatch: "bg-ink-muted", light: "navy-600", dark: "#b8bcc3", usage: "Secondary text" },
  { name: "line", swatch: "bg-line", light: "horchata-200", dark: "graphite #26282c", usage: "Borders and dividers" },
  { name: "brand", swatch: "bg-brand", light: "accent #9e2b25", dark: "accent-light #e5534b", usage: "Links and section labels" },
  { name: "brand-fill", swatch: "bg-brand-fill", light: "accent #9e2b25", dark: "#c2362e", usage: "Primary buttons" },
  { name: "on-brand", swatch: "bg-on-brand", light: "white", dark: "white", usage: "Text on primary buttons" },
];

// Status colors: a text color plus a -soft background, each flipping with the theme.
// They are also the three category hues (open source, hackathon, podcast)
const statusColors = [
  { name: "success", pill: "bg-success-soft text-success", light: "#2e6b45 on #e2efe4", dark: "#9fd4ae on #1f3d2c", usage: "Active, tips, open source" },
  { name: "info", pill: "bg-info-soft text-info", light: "#2d5f73 on #dfecf1", dark: "#a3cfde on #1c3a45", usage: "Notes, hackathons" },
  { name: "warning", pill: "bg-warning-soft text-warning", light: "#8a5410 on #f7ead2", dark: "#efc685 on #45361a", usage: "Cautions, podcasts" },
  { name: "danger", pill: "bg-danger-soft text-danger", light: "#9e2b25 on #f8e3e0", dark: "#e5534b on #2e1514", usage: "Errors, required fields" },
];

const typographyScale = [
  { name: "text-2xs", size: "16px (1rem)", lineHeight: "24px", usage: "Small pill badges only (status, category)" },
  { name: "text-xs", size: "20px (1.25rem)", lineHeight: "28px", usage: "Dates, meta (floor)" },
  { name: "text-sm", size: "20px (1.25rem)", lineHeight: "28px", usage: "Card body, captions (floor)" },
  { name: "text-base", size: "22px (1.375rem)", lineHeight: "32px", usage: "Standard body text" },
  { name: "text-lg", size: "28px (1.75rem)", lineHeight: "36px", usage: "Card titles, sub-headings" },
  { name: "text-xl", size: "32px (2rem)", lineHeight: "40px", usage: "Section titles" },
  { name: "text-2xl", size: "38px (2.375rem)", lineHeight: "46px", usage: "Page sub-headings" },
  { name: "text-3xl", size: "46px (2.875rem)", lineHeight: "54px", usage: "Page titles" },
  { name: "text-4xl", size: "56px (3.5rem)", lineHeight: "64px", usage: "Hero headings" },
  { name: "text-5xl", size: "68px (4.25rem)", lineHeight: "76px", usage: "Large hero text" },
  { name: "text-6xl", size: "72px (4.5rem)", lineHeight: "80px", usage: "Hero heading, laptops" },
  { name: "text-7xl", size: "76px (4.75rem)", lineHeight: "84px", usage: "Hero heading, wide screens" },
];

// Pages alternate light and dark sections (see AGENTS.md)
const lightSection = "bg-horchata-50 py-16 md:py-20 dark:bg-navy-900";
const darkSection =
  "border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950";
const container = "mx-auto max-w-[var(--container-max)] px-6";
const subheading = "mt-14 text-xl font-bold text-ink";
const note = "mt-2 max-w-3xl text-sm text-ink-muted";

// The table of contents demo tracks the sections of this page
const pageSections: Heading[] = [
  { level: 2, id: "colors", text: "Colors 🎨" },
  { level: 2, id: "typography", text: "Typography 🔤" },
  { level: 2, id: "layout", text: "Spacing & Layout 📐" },
  { level: 2, id: "components", text: "Buttons & Forms 🔘" },
  { level: 2, id: "cards", text: "Cards & Media 🖼️" },
  { level: 2, id: "posts", text: "Post Patterns 📝" },
  { level: 2, id: "accessibility", text: "Accessibility ♿" },
];

const cardSnippet = "rounded-2xl border border-line bg-surface-raised";

const inputClass =
  "mt-1 block w-full rounded-lg border border-horchata-300 bg-white px-4 py-3 text-navy-900 placeholder-navy-400 focus:border-horchata-500 focus:outline-none focus:ring-1 focus:ring-horchata-500 aria-[invalid=true]:border-danger dark:border-navy-600 dark:bg-navy-800 dark:text-horchata-100 dark:placeholder-navy-400 dark:focus:border-horchata-400 dark:focus:ring-horchata-400";

function ColorSwatch({ name, hex }: { name: string; hex: string }) {
  return (
    <div className="flex flex-col">
      <div
        className="h-16 w-full rounded-lg"
        style={{ backgroundColor: hex }}
      />
      <p className="mt-2 text-sm font-medium text-ink">{name}</p>
      <p className="text-xs text-ink-muted">{hex}</p>
    </div>
  );
}

export default function DesignSystemPage() {
  return (
    <>
      <PageHeader
        label="Reference"
        heading="Design System 🧩"
        description="Colors, typography, spacing, and component patterns used across francescoronel.com. Built with Tailwind CSS 4. Toggle the theme to see every token in dark mode."
      >
        <div className="mt-6">
          <ButtonLink
            href="https://69c087c8a9b267e23aa27530-wqalrhjovn.chromatic.com/"
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
          >
            Open Storybook
          </ButtonLink>
        </div>
      </PageHeader>

      {/* Colors */}
      <section className={darkSection}>
        <div className={container}>
          <SectionHeader id="colors" label="Tokens" title="Colors 🎨" />

          <h3 className="mt-10 text-xl font-bold text-ink">Navy (Teal Charcoal)</h3>
          <p className={note}>
            Teal charcoal for text and surfaces in light mode. Dark mode swaps
            these for graphite (below).
          </p>
          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
            {navyColors.map((c) => (
              <ColorSwatch key={c.name} name={c.name} hex={c.hex} />
            ))}
          </div>

          <h3 className={subheading}>Horchata (Linen + Brick Red)</h3>
          <p className={note}>
            Linen neutrals (50 to 500) for warm backgrounds and borders, then
            one brick red hue (600 to 950) for the accent. Brick red is the
            only accent: horchata-700 (#9e2b25) in light mode and accent-light
            (#e5534b) in dark mode. Don&rsquo;t use Tailwind&rsquo;s stock
            green, blue, purple or red.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
            {horchatColors.map((c) => (
              <ColorSwatch key={c.name} name={c.name} hex={c.hex} />
            ))}
          </div>

          <h3 className={subheading}>Accent Aliases</h3>
          <p className={note}>
            Shorter names for the brick red: accent (horchata-700) with
            accent-dark for hover in light mode, accent-light with
            accent-pale for hover in dark mode.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {accentColors.map((c) => (
              <ColorSwatch key={`accent-${c.name}`} name={c.name} hex={c.hex} />
            ))}
          </div>

          <h3 className={subheading}>Graphite (Dark Mode)</h3>
          <p className={note}>
            A cool near-black with neutral grays. In dark mode these values
            replace the navy steps used for surfaces and borders and the linen
            steps used for text, so every <code>dark:</code> class follows.
            The accent becomes a brighter brick red for text, and buttons use a
            deeper brick with white text. Every pair passes WCAG AA.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {darkModeColors.map((c) => (
              <ColorSwatch key={`dark-${c.name}`} name={c.name} hex={c.hex} />
            ))}
          </div>

          <h3 className={subheading}>Semantic Tokens</h3>
          <p className={note}>
            These switch values in dark mode on their own, so{" "}
            <code>bg-surface-raised text-ink border-line</code> needs no{" "}
            <code>dark:</code> pair. Prefer them in new code.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {semanticColors.map((c) => (
              <Card key={c.name} className="p-5">
                <div className={`h-10 w-10 rounded-lg border border-line ${c.swatch}`} />
                <p className="mt-3 font-medium text-ink">{c.name}</p>
                <p className="text-sm text-ink-muted">{c.usage}</p>
                <p className="text-sm text-ink-muted">
                  {c.light} / {c.dark}
                </p>
              </Card>
            ))}
          </div>

          <h3 className={subheading}>Status Colors</h3>
          <p className={note}>
            Pair each text color with its soft background, like{" "}
            <code>bg-success-soft text-success</code>. They also flip with the theme.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statusColors.map((c) => (
              <Card key={c.name} className="p-5">
                <span className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${c.pill}`}>
                  {c.name}
                </span>
                <p className="mt-3 text-sm text-ink-muted">{c.usage}</p>
                <p className="text-sm text-ink-muted">Light: {c.light}</p>
                <p className="text-sm text-ink-muted">Dark: {c.dark}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Typography */}
      <section className={lightSection}>
        <div className={container}>
          <SectionHeader id="typography" label="Tokens" title="Typography 🔤" />

          <Card className="mt-10 p-6">
            <p className="text-3xl font-bold text-ink">Latina Essential</p>
            <p className="mt-2 text-sm text-ink-muted">
              The only typeface, used for headings, body, labels and UI.
              Self-hosted with <code>next/font/local</code> from{" "}
              <code>public/fonts/</code>. Designed by Latinotype.
            </p>
            <div className="mt-6 space-y-3 text-lg text-ink">
              <p className="font-light">Light (300): The quick brown fox jumps over the lazy dog</p>
              <p className="font-medium">Medium (500): The quick brown fox jumps over the lazy dog</p>
              <p className="font-bold">Bold (700): The quick brown fox jumps over the lazy dog</p>
              <p className="font-black">Heavy (900): The quick brown fox jumps over the lazy dog</p>
            </div>
          </Card>

          <h3 className={subheading}>Type Scale</h3>
          <p className={note}>
            20px floor for readability. The one exception is text-2xs (16px),
            kept for small pill badges and the table of contents.
          </p>
          <Card className="mt-6 divide-y divide-line">
            {typographyScale.map((t) => (
              <div
                key={t.name}
                className="flex flex-wrap items-center gap-x-6 gap-y-1 p-4 sm:flex-nowrap"
              >
                <div className="w-24 flex-shrink-0 sm:w-28">
                  <p className="font-mono text-sm font-medium text-brand">{t.name}</p>
                </div>
                <div className="flex-shrink-0 sm:w-40">
                  <p className="text-sm text-ink-muted">{t.size}</p>
                  <p className="text-xs text-ink-muted">LH: {t.lineHeight}</p>
                </div>
                <p
                  className="min-w-0 basis-full font-bold text-ink sm:flex-1 sm:basis-auto"
                  style={{ fontSize: t.size.split(" ")[0] }}
                >
                  Aa
                </p>
                <p className="hidden text-sm text-ink-muted md:block">{t.usage}</p>
              </div>
            ))}
          </Card>
        </div>
      </section>

      {/* Spacing & Layout */}
      <section className={darkSection}>
        <div className={container}>
          <SectionHeader id="layout" label="Layout" title="Spacing & Layout 📐" />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { name: "Container Max Width", value: "1200px", detail: "var(--container-max) with px-6 padding" },
              { name: "Section Padding", value: "py-16 md:py-20", detail: "64px on phones, 80px from md up" },
              { name: "Card Radius", value: "rounded-2xl (16px)", detail: "Cards, modals and photo cards" },
            ].map((item) => (
              <Card key={item.name} className="p-5">
                <p className="font-medium text-ink">{item.name}</p>
                <p className="mt-1 font-mono text-sm text-brand">{item.value}</p>
                <p className="mt-2 text-sm text-ink-muted">{item.detail}</p>
              </Card>
            ))}
          </div>

          <h3 className={subheading}>Shadows</h3>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {[
              { name: "shadow-sm", detail: "Subtle elevation", className: "shadow-sm" },
              { name: "shadow-md", detail: "Clickable card on hover", className: "shadow-md" },
              { name: "shadow-lg", detail: "Blog card on hover", className: "shadow-lg" },
            ].map((s) => (
              <div key={s.name} className={`rounded-2xl bg-surface-raised p-6 ${s.className}`}>
                <p className="font-medium text-ink">{s.name}</p>
                <p className="mt-1 text-sm text-ink-muted">{s.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Buttons & Forms */}
      <section className={lightSection}>
        <div className={container}>
          <SectionHeader id="components" label="Components" title="Buttons & Forms 🔘" />

          <h3 className="mt-10 text-xl font-bold text-ink">Buttons</h3>
          <p className={note}>
            <code>{"<Button>"}</code> and <code>{"<ButtonLink>"}</code> from{" "}
            <code>components/ui/button.tsx</code>, in sizes sm, md and lg.
            Primary is brick red with white text in both themes.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button size="lg">Primary Button</Button>
            <Button>Primary, md</Button>
            <Button size="sm">Primary, sm</Button>
            <Button variant="secondary" size="lg">Secondary Button</Button>
            <Button disabled>Disabled</Button>
          </div>

          <h3 className={subheading}>Badges</h3>
          <p className={note}>
            <code>{"<Badge tone>"}</code> uses the status colors, plus neutral.
            Post categories map to tones through <code>CATEGORY_TONES</code>.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Badge tone="success">Active</Badge>
            <Badge tone="info">Hackathon</Badge>
            <Badge tone="warning">Podcast</Badge>
            <Badge tone="danger">Error</Badge>
            <Badge>Side Project</Badge>
            <Badge tone="success" size="md">Upcoming</Badge>
          </div>

          <h3 className={subheading}>Links</h3>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <a
              href="#components"
              className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
            >
              Standard Link →
            </a>
            <a
              href="#components"
              className="text-sm font-medium text-ink underline decoration-horchata-300 underline-offset-2 hover:text-horchata-700 dark:decoration-navy-500 dark:hover:text-horchata-400"
            >
              Underlined Link
            </a>
          </div>

          <h3 className={subheading}>Form Fields</h3>
          <p className={note}>
            The contact, newsletter and event invite forms share this field
            style. Invalid fields get a danger border and a message under them.
          </p>
          <div className="mt-6 max-w-md space-y-5">
            <div>
              <label htmlFor="ds-name" className="block text-sm font-medium text-ink">
                Your name
              </label>
              <input id="ds-name" type="text" placeholder="Ada Lovelace" className={inputClass} />
              <p className="mt-1 text-xs text-ink-muted">Hint text sits under the field.</p>
            </div>
            <div>
              <label htmlFor="ds-email" className="block text-sm font-medium text-ink">
                Email
              </label>
              <input
                id="ds-email"
                type="email"
                defaultValue="not-an-email"
                aria-invalid="true"
                aria-describedby="ds-email-error"
                className={inputClass}
              />
              <p id="ds-email-error" className="mt-1 text-sm text-danger">
                Enter a valid email address.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cards & Media */}
      <section className={darkSection}>
        <div className={container}>
          <SectionHeader id="cards" label="Components" title="Cards & Media 🖼️" />
          <p className={`${note} mt-3`}>
            <code>{"<Card>"}</code> is <code>{cardSnippet}</code>: white on
            linen, graphite in dark mode. Pass <code>interactive</code> for the
            hover lift on clickable cards. Cards should show a picture whenever
            there is one.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card className="self-start p-6">
              <h3 className="text-lg font-bold text-ink">Standard Card</h3>
              <p className="mt-2 text-sm text-ink-muted">
                For testimonials, offers and other content without a picture.
              </p>
            </Card>

            <Card as="a" href="#cards" interactive className="group flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] w-full bg-surface-muted">
                <Image
                  src="/images/speaking/github-universe-2026-config-slide.jpeg"
                  alt="Frances on stage at GitHub Universe 2026"
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                  Photo Card
                </p>
                <p className="mt-2 text-xl font-bold text-ink group-hover:text-horchata-700 dark:group-hover:text-horchata-400">
                  16:9 photo, then text
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  Used for AI work on Home, Work and Work With Me.
                </p>
              </div>
            </Card>

            <Card className="flex flex-col overflow-hidden">
              <Image
                src="https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog-covers/accenture-alexa-hackathon-LBDsvEd55t3JWn6y1sfMgLnlwCDn4O.png"
                alt="Post cover for Accenture Alexa Hackathon"
                width={1200}
                height={630}
                className="h-48 w-full object-cover"
              />
              <div className="p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
                  Post Cover
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  Every post needs a featured image. Without a photo, use a
                  1200&times;630 cover: the title, a category label and a 3D
                  emoji on the brick red shape.
                </p>
              </div>
            </Card>
          </div>

          <h3 className={subheading}>Logos</h3>
          <p className={note}>
            Organization logos have transparent backgrounds. When the ink is
            too dark for dark mode, add a light <code>-dark</code> companion
            file, list it in <code>lib/logo-variants.ts</code>, and render the
            logo with <code>{"<LogoImage>"}</code> to swap it in. Toggle the
            theme to see it.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {[
              { src: "/images/organizations/github.png", alt: "GitHub" },
              { src: "/images/organizations/notion.svg", alt: "Notion" },
              { src: "/images/organizations/anthropic.svg", alt: "Anthropic" },
            ].map((logo) => (
              <Card key={logo.src} className="flex h-24 w-40 items-center justify-center p-4">
                <LogoImage src={logo.src} alt={logo.alt} width={120} height={48} className="h-12 w-auto object-contain" />
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Post patterns */}
      <section className={lightSection}>
        <div className={container}>
          <SectionHeader id="posts" label="Patterns" title="Post Patterns 📝" />
          <div className="mt-10 grid gap-10 md:grid-cols-[1fr_280px]">
            <div>
              <h3 className="text-xl font-bold text-ink">Progress Dots Table of Contents</h3>
              <p className={note}>
                <code>{"<TableOfContents>"}</code> sits beside long posts.
                Sections you&rsquo;ve passed fill in with the accent, the line
                fills down to the current section, and a counter shows how far
                along you are. Trailing emoji are dropped from the labels. The
                one here follows the sections of this page, so scroll to watch
                it move.
              </p>
            </div>
            <Card className="self-start p-5 md:sticky md:top-24">
              <TableOfContents headings={pageSections} />
            </Card>
          </div>
        </div>
      </section>

      {/* Accessibility & section patterns */}
      <section className={darkSection}>
        <div className={container}>
          <SectionHeader id="accessibility" label="A11y" title="Accessibility ♿" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <Card className="p-5">
              <p className="font-medium text-ink">Focus Ring</p>
              <p className="mt-2 text-sm text-ink-muted">
                Every focusable element gets a 2px outline with a 2px offset on{" "}
                <code>:focus-visible</code>: navy-700 in light mode, horchata-200
                in dark mode.
              </p>
              <button className="mt-4 rounded-lg border border-line px-4 py-2 text-sm text-ink">
                Tab to me
              </button>
            </Card>
            <Card className="p-5">
              <p className="font-medium text-ink">Contrast</p>
              <p className="mt-2 text-sm text-ink-muted">
                Text and accents pass WCAG AA in both themes. The brick ramp
                (horchata-600 and up) fails on dark surfaces, so pair it with{" "}
                <code>dark:text-accent-light</code> for labels or{" "}
                <code>dark:text-horchata-400</code> for links. CI runs axe on
                every PR.
              </p>
            </Card>
            <Card className="p-5">
              <p className="font-medium text-ink">Minimum Font Size</p>
              <p className="mt-2 text-sm text-ink-muted">
                text-xs and text-sm are both 20px, which keeps text readable and
                stops iOS Safari zooming into inputs. text-2xs (16px) is only for
                pill badges and the table of contents.
              </p>
            </Card>
            <Card className="p-5">
              <p className="font-medium text-ink">Dark Mode and Motion</p>
              <p className="mt-2 text-sm text-ink-muted">
                The site follows the system theme until someone picks one with
                the sun and moon toggle. The logo marquee and smooth scrolling
                stop for people who prefer reduced motion.
              </p>
            </Card>
          </div>

          <h3 className={subheading}>Section Patterns</h3>
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <Card className="p-5">
              <SectionHeader label="Label" title="Section Heading 👋🏽" size="sm" as="h3" />
              <p className="mt-3 text-sm text-ink-muted">
                Every section opens with <code>{"<SectionHeader>"}</code>: a
                short uppercase brick red label, then a title case heading
                that ends with an emoji. Emoji with skin tones always use the medium skin tone, like 👋🏽.
              </p>
            </Card>
            <Card className="p-5">
              <p className="font-medium text-ink">Background Alternation</p>
              <p className="mt-2 text-sm text-ink-muted">
                Page header (light), then sections alternate dark and light,
                ending with the light Connect section and the dark footer.
                Light is horchata-50 (graphite #0f1012 in dark mode), dark is
                horchata-100 (graphite #08090a), like this page.
              </p>
            </Card>
          </div>
        </div>
      </section>

      <ConnectCTA />
    </>
  );
}
