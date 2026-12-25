# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Copilot, Codex, and others) when working with code in this repository. `CLAUDE.md` imports it, so keep shared instructions here.

---

# francescoronel.com 🌐

My personal website — migrated from Webflow to a fully self-owned Next.js stack

No more vendor lock-in, full data ownership, prompt-driven editing ⚡

## Tech Stack 🛠️

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, React 19) |
| Styling | Tailwind CSS 4 + `@tailwindcss/typography` |
| Content | MDX blog posts + JSON data files |
| MDX | `next-mdx-remote/rsc` with remark-gfm, rehype-slug, rehype-autolink-headings, rehype-pretty-code |
| Search | Pagefind (static binary search index, zero client payload) |
| Images | Vercel Blob (new images), legacy external hosts via `remotePatterns` |
| Analytics | Vercel Analytics + Speed Insights (custom events via `lib/analytics.ts`) |
| Hosting | Vercel |
| Fonts | Latina Essential via `next/font/local` (`public/fonts/`) |
| Perf/A11y | Lighthouse via the shared `web-quality.yml` (URLs in `.github/workflows/pr.yml`), axe-core via Playwright (`e2e/a11y.spec.ts`) |
| Errors | Sentry (`instrumentation.ts`, `instrumentation-client.ts`, `sentry.*.config.ts`) |
| Tests | Playwright (`e2e/`, including visual regression against `e2e/visual.spec.ts-snapshots/`), Storybook + Vitest component tests (`*.stories.tsx`) |

## Architecture 🏗️

### Content System 📝

- **~700 blog posts** as individual MDX files in `content/posts/`
- Each has YAML frontmatter — title, date, optional `updated` (set it when you meaningfully revise a post; it feeds dateModified and the sitemap), excerpt, featuredImage, optional `cardImage` or `cardEmoji` (see Card Images), categories, tags, organizations, skills, source, and optional `bluesky`, `linkedin` and `substack` share URLs (see Discussion Under Posts)
- `lib/post-checks.test.ts` fails CI when a post breaks the rules: every post must compile as MDX (a post that doesn't silently shows as raw text), have a title no other post uses, name a language on code blocks, use known categories/tags/orgs, link only to posts and downloads that exist, give every image alt text that says what it shows, use 🏽 on skin-tone emoji, have no em dashes outside code and “curly-quoted” words from other people, have a 50 to 200 character excerpt and a title of 70 characters or less, and have a featured image of its own (a photo, a screenshot or a branded cover, never the generic category or organization picture), hosted on Vercel Blob or under `/images/`. Posts dated from its `NEW_POST_CUTOFF` on also need images hosted on Vercel Blob
- **Structured data** in JSON files: testimonials, organizations, skills, awards, experience, education, categories, tags
- Every testimonial in `content/testimonials.json` has `topics` (`ai`, `mentoring`, `teaching`, `teamwork`, `community`). `/mentoring` shows the ones tagged `mentoring`, and the homepage AI Work section shows up to three tagged `ai` (`testimonialsByTopic()` in `lib/testimonials.ts`). Each has a `date` (YYYY-MM-DD) when known, and `/testimonials` lists newest first, undated ones last. Cards show the organization's logo: its `logo` in `content/organizations.json`, otherwise `public/images/organizations/<slug of the name>.svg` or `.png`, otherwise its first letter (`testimonialLogo()`). Add quotes word for word, only with the person's OK to publish
- A skill's `category` in `content/skills.json` puts it in one of the groups on `/about` and `/for-llms` (`lib/skill-groups.ts`). Skills with no category stay tags only, so posts and roles that use them still link
- The "N+ blog posts" stat comes from `blogPostStat()` in `lib/stats.ts` on every page, so the pages can't disagree
- Everything loaded at build time via `lib/content.ts` — synchronous file reads, no database

### Content Sources 📚

Posts consolidated from 5 platform eras:
- **Webflow** (primary, highest priority in dedup)
- **WordPress**
- **Hugo v3, v2, v1** (Jekyll)

Dedup script (`scripts/migrations/dedup-posts.js`) keeps the Webflow version when duplicates exist and generates redirect entries in `scripts/dedup-redirects.json`

### Routing 🗺️

- **Static pages**: `/`, `/about`, `/posts`, `/categories`, `/contact`, `/speaking`, `/mentoring`, `/mentoring/sessions`, `/mentoring/portal` (noindex mentee sign-in, see Mentee Portal), `/newsletter/confirmed` (noindex page the newsletter confirm link lands on), `/now`, `/portfolio`, `/work`, `/uses`, `/testimonials`, `/organizations`, `/for-llms`, `/tags`, `/design-system`, `/essays`, `/talks` (every slide deck), `/escape-rooms` (every escape room Frances has played, from `content/escape-rooms.json`; add a room there), `/ideas` (story, startup, post and talk ideas from `content/ideas.json`, filterable, each card anchored at `/ideas#<slug>`), `/privacy` (plain-language privacy policy; Google's OAuth consent screen for the Gemini notes links to it, so keep its Google data section true to `lib/gemini-notes.ts`)
- **Dynamic SSG**: `/posts/[slug]`, `/categories/[slug]`, `/tags/[slug]`, `/experience/[slug]`, `/education/[slug]`, `/awards/[slug]`, `/organizations/[slug]`, `/testimonials/[slug]`, `/talks/[slug]` (a slide deck, see Slides), `/talks/[slug]/presenter` (its noindex presenter view)
- **Route handlers**: `/feed` (RSS with the full text of the 50 newest posts, rendered by `lib/feed-html.ts` with absolute image and link URLs), `/api/discussion/[slug]` (Bluesky replies for a post, see Discussion Under Posts), `/posts/<slug>.md` (any post as Markdown: `app/posts-md/[slug]/route.ts` via a rewrite in `next.config.ts`, built by `lib/post-markdown.ts`, advertised on each post with `<link rel="alternate" type="text/markdown">`), `/llms-full.txt` (every essay in full as one Markdown file, same builder), `/speaker-kit.txt` (plain-text bio, headshot URL and talk list from `lib/speaking.ts`, which also feeds the speaker kit card on `/speaking#speaker-kit`), `/api/newsletter` and `/api/newsletter/confirm` (double opt-in, see Newsletter), `/api/mentoring-sessions` (past mentoring bookings from the Cal.com v2 API, first name and last initial only and no booking notes, merged into the saved history in `content/mentoring-sessions.json` on `/mentoring` and `/mentoring/sessions`; needs `CAL_COM_API_KEY`. Cal.com's `status` filter only takes `upcoming`, `recurring`, `past`, `cancelled` or `unconfirmed`. `.github/workflows/mentoring-sessions-live.yml` runs `e2e/mentoring-sessions-live.spec.ts` against the live site daily, with `playwright.mentoring.config.ts`), `/api/portal/sign-in`, `/api/portal/session` and `/api/portal/sign-out` (see Mentee Portal), `/api/social-upload`, `/api/stripe-webhook` (emails the cal.com booking link to prepaid mentoring package buyers through Resend; needs `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY` and `RESEND_FROM`, and its payment link IDs are listed in the route), `/api/contact` (the form on `/contact`, see Contact Form), `/api/invite` (event invites from the form on `/speaking#invite-form`: emails Frances the details with reply-to the organizer, sends the organizer an auto-reply of fixed text with at most their first name, honeypot plus a 3-second fill time and 3 invites per IP per 10 minutes; needs `RESEND_API_KEY`, `RESEND_FROM` and `INVITE_TO_EMAIL`, `SLACK_WEBHOOK_URL` optional)
- **Metadata routes**: `/robots.txt` (`app/robots.ts`), `/sitemap.xml` (`app/sitemap.ts`)
- Old `/blog/...` URLs redirect to `/posts/...` in `next.config.ts`. Always link to `/posts/<slug>`.

### Cross-Linking 🔗

Organizations are the **hub entity** — each org page (`/organizations/[slug]`) aggregates:
- Work experience (matched by company name)
- Blog posts (matched by org slug in frontmatter)
- Testimonials (matched by organization name)
- Education (matched by institution name)
- Awards (matched by organization name)

Experience and education detail pages link back to their org page — the About page timeline links to both detail pages and org pages

### Search 🔍

Pagefind indexes all 787+ rendered HTML pages at build time — the search component (`components/ui/pagefind-search.tsx`) lazy-loads Pagefind JS (~10KB) on first focus and fetches small index chunks per query

Zero client-side content payload — works great even on 3G

### Image Handling 🖼️

- `next/image` for hosts in `remotePatterns` (Vercel Blob, Webflow CDN, WordPress, Imgur, GitHub, etc.)
- Fallback `<img>` tag for unrecognized hosts
- `components/mdx/mdx-components.tsx` has the `OPTIMIZED_HOSTS` set — must match `next.config.ts` remotePatterns

### Card Images 🃏

Cards should show a picture without much text. Pick the card picture in this order:
1. **The featured image**, when it's a photo, an illustration or Frances's own design work (icons, logos, desktops) with little text. Nothing to set.
2. **A picture from the post body** that is a photo or a graphic with little text (a device mockup, an app icon, a map, a Zoom gallery). Skip pictures that are mostly white or empty background (a product shot on white, a page with wide margins): cards crop to 16:9, so they read as blank. Set `cardImage:` to that image's exact URL from the body.
3. **A brand logo cover**, when the post is about one product, tool or language (GitHub, TypeScript, WordPress, Asana): its logo on its brand color, from `npm run card:logo -- <slug>` (`scripts/make-card-logo.mjs`, Simple Icons slugs). Set `cardImage: "/images/card-logos/<slug>.jpg"`; on push the upload workflow moves it to Blob like any post image. Posts about the same product share one file, so first `grep -r "card-logos/<slug>-" content/posts` and reuse that Blob URL if it exists. Skip it when the brand is only the venue (a talk at a company), and for Slack, which most posts mention.
4. **An emoji tile**, when the post has none of these (only flyers, title covers, third-party logos, UI or text screenshots). Set `cardEmoji: "🔔"`; cards show one Fluent 3D emoji on the brick blob over dotted linen (`components/ui/emoji-tile.tsx`).

`cardImage` and `cardEmoji` only change cards; `featuredImage` still feeds the post page, share cards, the feed and cross-posts. `lib/post-checks.test.ts` fails when a post sets both, when `cardImage` isn't one of the post's own hosted images or a `card-logos/` cover, and when the featured image is a generated title cover (`/blog-covers/`) with neither set. Projects in `content/projects.json` with an `emoji` and no `logo` get a tile too, and homepage cards in `featured-projects.tsx` and `ai-work.tsx` take an `emoji` field. The emoji pictures live in `public/images/emoji/<code points>.webp` (MIT, github.com/microsoft/fluentui-emoji; people use the Medium tone file, and the frontmatter still writes 🏽). `lib/card-emoji.test.ts` fails when an emoji has no picture: download the 3D PNG from that repo, convert it to WebP and name it with `cardEmojiKey()`.

### Link Preview Cards 🔗

A bare URL on its own line in a post renders as a preview card (`components/ui/link-preview.tsx`). The card data (title, description, image, site name) comes from `content/link-previews.json`, so builds never fetch the linked pages. After adding a post with new bare URLs, run `npm run links:refresh` and commit the JSON: it fetches only the `<head>` of pages not cached yet and skips non-HTML links. `lib/link-previews.test.ts` fails when a post links to a URL the cache is missing; an uncached URL renders as a plain link. `npm run links:refresh -- --all` refetches everything

### Discussion Under Posts 💬

Article posts end with a "Join the Conversation" section (`components/ui/post-discussion.tsx`). Once the browser is idle after the post loads, it calls `/api/discussion/<slug>` (`app/api/discussion/[slug]/route.ts`, cached 10 minutes on Vercel's CDN) once per page, which shows:
- **Bluesky replies**: the thread under Frances's own Bluesky post that links to the blog post, found through Constellation's backlinks index (`constellation.microcosm.blue`, data from January 2025 on), or the post named in `bluesky:` frontmatter, which wins. Replies she hid with Bluesky's "hide reply" and posts with moderation labels stay off the site
- **Shared on Bluesky by**: other people's posts that link to it
- **LinkedIn and Substack** as buttons only: LinkedIn limits reading comments to approved partners and Substack has no public API, so their comments can't be shown. A button appears only once the post is live there; there are no generic share buttons. The live links come from Buffer by themselves (`lib/buffer-links.ts`): once Frances publishes a Buffer draft that links the blog post, Buffer records the live post's URL (`externalLink`), and the route reads her 100 latest sent posts, cached for an hour for the whole site. This needs `BUFFER_API_KEY` in the Vercel project's env as well as in GitHub. `linkedin:` or `substack:` frontmatter still wins, for a post shared some other way

The section stays hidden until there is at least one reply or share, even when the buttons have somewhere to go. Once there is, a "💬 N replies" link next to the date at the top of the post jumps down to it (`#discussion`, `DiscussionJumpLink`). Commenters show by first name only (the first word of their Bluesky display name, or of their handle when they have none), linking to their Bluesky profile, with their Bluesky avatar. The API never returns full names. New posts get their Bluesky thread from the **Post to Bluesky** step in `crosspost.yml` (see Cross-posting setup). When sharing on Bluesky by hand, link the full `francescoronel.com/posts/<slug>` URL (not a shortener like lnkd.in) so the thread is found. `lib/discussion.ts` holds the parsing and moderation logic.

**Preview with sample replies:** add `?discussion=mock` to any post URL on a preview deployment or local build (`lib/discussion-mock.ts`). Production ignores it.

### Slides 🎞️

Talk decks live at `/talks/<slug>`, one file each in `content/talks/<slug>.mdx` (`lib/talks.ts`). The player (`components/ui/slide-viewer.tsx`) shows one 16:9 slide at a time: buttons, arrow keys, a tap or a swipe to move, F or the Present button for full screen, and `#slide-N` in the URL for any slide. Under it, "All slides" lists every slide's picture and text, so search engines, Pagefind and screen readers get the words.

A deck holds two kinds of slides, which can mix:
- **Imported slides** (Keynote, Google Slides, Speaker Deck, SlideShare, Scribd): export or download the deck as a PDF, then `npm run deck:import -- deck.pdf --slug <slug> --title "<title>" --date YYYY-MM-DD [--event "<event>"] [--post <post-slug>] [--original <url>]`. It writes one WebP per page to `public/images/talks/<slug>/` and the deck's `slides:` frontmatter with each page's text (`scripts/import-deck.mjs`, needs poppler). Add `notes:` to any slide by hand; running the import again keeps them. On a branch push, `upload-post-images.yml` moves the pictures to Vercel Blob like post images
- **HTML slides**: MDX in the file's body, one slide per block separated by a line with only `---`. They come after the imported slides. A line starting `Notes:` ends a slide's MDX; the rest of the block is its speaker notes. They follow the site's light and dark mode. Lay them out with the components in `components/talks/slide-layouts.tsx` (`SlideCover`, `SlideSplit` for a photo beside text, `SlideSection`, `SlideStatement`, `SlideCards`, `OldNew`, `SlideQuote`, `Stat`), which size text to the slide. Props must be plain strings: the MDX renderer drops JS expressions, so write `columns="4"`, not `columns={4}` or a `{<>...</>}` prop. Set `cover:` in the frontmatter for a deck with no imported slides

**Presenter view** (`/talks/<slug>/presenter`, noindex, `components/ui/presenter-view.tsx`): the Presenter button or P on the player opens it in a new window, with the current and next slide, the speaker notes (A−/A+ sizes, remembered), a talk timer that starts on the first move, and the time of day. Put the player window full screen on the projector and keep the presenter view on the laptop: arrow keys, Space or a clicker in either window move both, through a `BroadcastChannel` (`lib/slide-sync.ts`), so both must be in the same browser.

A deck's `post:` links both ways: the deck page gets a "Read the write-up" button and the post gets "View the slides" under its excerpt. URLs and bare domains in slide text and notes show as links (`slideTextParts()` in `lib/talks.ts`); fix dead or renamed links in the text by hand after an import.

`lib/talks.test.ts` fails when a deck names a post that doesn't exist or a picture that isn't there.

### Code Blocks 🧑🏽‍💻

Fenced code blocks in posts are highlighted at build time by rehype-pretty-code (Shiki), so no highlighter ships to the browser. The theme in `lib/code-highlighting.ts` colors tokens with `--code-*` CSS variables, which `.code-block` in `app/globals.css` points at design tokens (brand for keywords and tags, `success` for strings, `warning` for numbers, `info` for functions and attributes, `ink-muted` for comments), so the colors follow the palette, flip with dark mode and pass AA. `components/mdx/code-block.tsx` adds a bar with the language and a Copy button. On phones the block goes full width and long lines wrap, with the wrapped part indented, instead of scrolling sideways. Give fences a language (` ```html `) so they get colors and a label; fences without one render as plain text.

### MDX Sanitization 🧹

`lib/sanitize-mdx.ts` escapes bare `<` characters outside code blocks/inline code to prevent JSX parse errors — blog post rendering has a try/catch fallback to raw text if MDX compilation fails

### Redirects ↩️

`next.config.ts` has comprehensive redirects covering:
- Webflow CMS template URLs (`/detail_blog/`, `/detail_testimonials/`, etc.)
- Hugo date-based permalinks (`/:year/:month/:day/:slug`)
- Hugo content directories (`/posts/`, `/adventures/`)
- WordPress URL patterns
- Trailing slash normalization
- RSS feed aliases, old page paths
- 242 dedup redirects from `scripts/dedup-redirects.json`

### Error Monitoring 🚨

Sentry org `fvcproductions`, project `fvcproductions`. Events are tagged with the Vercel environment (`production`, `preview`, `development`) and the commit SHA as the release, and every alert below only looks at `production`:
- **New issues**: an error the site has never thrown before
- **Regression in production**: a resolved issue comes back, or an archived one reappears
- **Issue spiking in production**: one issue passes 25 events in an hour
- **Site down or error surge**: the homepage uptime check fails twice in a row (checked every 5 minutes), or the whole site passes 50 errors in an hour

The browser SDK loads only when a page throws (`lib/lazy-sentry.ts`, like Sentry's Loader Script in lazy mode): errors are buffered until it's ready, so pages that never throw skip its ~78 KB. Client performance traces are off as a result; Speed Insights covers Core Web Vitals.

Noise from browser extensions and link scanners is filtered in `sentry.client.config.ts` (`ignoreErrors`, `denyUrls`). Add to that list rather than muting alerts.

### Analytics 📊

Vercel Analytics (pageviews and custom events) and Speed Insights (Core Web Vitals), loaded in `components/layout/analytics.tsx` only on Vercel. There is no Google Analytics; it was removed to save ~190 KB of script per page. The Google Ads tag that ran on the mentoring pages was removed too (the campaign ended). Custom events go through `trackEvent()` in `lib/analytics.ts`, which queues them until Vercel's script loads and never throws.

| Event | Fired by |
|---|---|
| `ui_click` | Every button, `role="button"`, `<summary>`, same-page `#` link and `[data-track]` element, with `label`, `element` and `page` (`components/layout/analytics-events.tsx`). A form's submit button counts as `form_submit` instead, unless the browser's validation stops the submit |
| `form_submit` | Every form, with `form` (its label, id, action or submit button text) and `page`; never field values |
| `ui_change` | Selects, checkboxes, radios and text boxes outside a form (list filters), with `label`, `page` and the picked option or checked state; never typed text |
| `search` | Search overlay, once per search (picked result or closed) |
| `outbound_click`, `contact_click`, `file_download` | Any link on the site (`components/layout/analytics-events.tsx`) |
| `newsletter_signup` | The newsletter form, with `status` (`success`, `already_sent` or `error`), `form` (which variant) and, when it didn't send, `reason` (`invalid`, `rate_limited`, `send_failed`, `not_configured`, `http_<status>` or `network`). Never the address |
| `contact_form_submit` | The contact form, with `status` (`success`, `invalid`, `rate_limited` or `error`), `topic` and, when it didn't send, `reason` (the bad field names, `rate_limited`, the server's reason such as `send_failed`, `http_<status>` or `network`). Never names, emails or message text |
| `invite_submit` | The event invite form on `/speaking`, with `status`, `ask_type`, `format`, `audience`, `travel` and `ref` (which "Invite me" link brought them) |
| `page_not_found` | `app/not-found.tsx` |
| `theme_change`, `filter_posts` | Theme toggle, category filter |
| `post_read` | Scrolling 90% of the way through a blog post (`components/ui/track-post-read.tsx`, article layout only, so project pages at `/posts/<slug>` don't count) |
| `easter_egg` | Every egg in Easter Eggs below, once each time it opens (not on repeat taps while it shows), with `name` and `trigger` (which button or key found it, e.g. `hero_flag`, `konami`, `now_chip`) |
| `list_action` | Copy, Random and Share on a `<CardList>` in a post (`components/mdx/card-list.tsx`), with `action` |
| `idea_surprise` | The "Surprise me" button on `/ideas` (`components/ui/ideas-board.tsx`), with the `idea` and `kind` it landed on |
| `code_copy` | The Copy button on a code block in a post (`components/ui/copy-code-button.tsx`), with `language`, once per copy (not again while "Copied" shows) |
| `photo_swipe` | A finished swipe in the post photo viewer (`components/ui/lightbox.tsx`), with `action` (`next`, `previous` or `close`). Taps on its buttons are already `ui_click` |

**Every interaction is tracked by default.** The first three rows need no code: any `<button>` gets `ui_click` under its accessible name (set `data-track="..."` for a clearer label). A clickable element that isn't a button, link or form field needs `data-track` or `role="button"`, or the listener can't see it: `lib/analytics-coverage.test.ts` reads every component and fails CI when one is missing, and when this table and the event names in the code disagree. Components with something richer to say (a search term, a form's status) also call `trackEvent()` with their own event; add it to this table.

Custom events count against the Vercel plan's event quota, so don't add per-scroll or per-keystroke events. `e2e/analytics.spec.ts` checks the events in a real browser, and the axe gate (`e2e/a11y.spec.ts`) makes sure every control has the accessible name its label comes from.

### Easter Eggs 🐾

Small surprises found by tapping things. Each one is a client component in `components/ui/eggs/` (with a CSS module and a test) that wraps its own trigger, except where noted. Every one works by tap, since most visitors are on phones.

| Egg | Found by | Code |
|---|---|---|
| Peru confetti: red and white confetti with "¡Arriba Perú!" | The 🇵🇪 in the homepage hero, typing "peru" anywhere outside a form field, or the Konami code | `components/ui/easter-eggs.tsx` (mounted in `app/layout.tsx`; `<EggButton>` and `triggerEgg()` in `lib/eggs.ts` start it, and `peru-confetti.tsx` loads only then) |
| Emoji cards: the emoji's Unicode name and code points | The other emoji in the homepage hero bullets | `emoji-card.tsx` |
| Hola: the headline flips to "¡Hola, soy Frances!" | The 👋🏽 in the homepage headline | `hola-greeting.tsx` |
| Sky clock: Concord, CA at Frances's time of day and season, with her time and yours | The time "right now" chip (homepage and `/now`) | `sky-clock.tsx`, scene in `concord-scene.tsx` and `concord-sky.ts` |
| Pup hello: Luna and Sueño sitting, and a boop counter | The pups "right now" chip | `pup-hello.tsx` |
| Orange tree: one more orange per tap, harvest at five | The orange trees chip or the 🍊 on `/now` | `orange-tree.tsx` |
| Scuba bubbles | The Divemaster chip or the 🤿 on `/now` | `scuba-bubbles.tsx` |
| Memoji moods: the header memoji cycles through eight moods | The memoji on `/now` | `memoji-moods.tsx` |
| Alpaca with a mic trots across the screen | The 🎤 in the `/speaking` heading or the big microphone picture | `alpaca-trot.tsx` |
| Robot waves "You read the whole thing" | Scrolling to the end of a post body (the `data-post-end` marker) | `components/ui/reading-progress.tsx` |
| Pups peek up from the bottom of the screen | "Supervised by Luna & Sueño" in the footer | `pups-peek.tsx` |

Not eggs, but the same spirit: a one-time console greeting that points developers at the repo and agents at `/llms.txt` (`easter-eggs.tsx`), the 404 page's sploot sticker of the pups, and the "right now" chips themselves (`components/ui/right-now.tsx`), which show Frances's local time and what the pups are probably doing at that hour. Edit `RIGHT_NOW` in `lib/right-now.ts` when life changes. The pup stickers in `public/images/eggs/` were made in Gemini from Frances's photos; keep Luna on the left.

Rules for eggs, old and new:
- **One egg per PR**, so each can be previewed and kept or dropped on its own.
- **Tap first.** The trigger is a real `<button>` with an `aria-label`, and a bigger picture or chip makes a better trigger than a small emoji. Keyboard and typed triggers are a bonus.
- **Decorative.** The animation is `aria-hidden` and `pointer-events-none`, and repeat taps while it shows don't restart it.
- **Screen readers hear one short message.** Render `<EggStatus>` (`components/ui/eggs/egg-status.tsx`) next to the button all the time and pass the message only while the egg shows; keep the visible bubble `aria-hidden` so it isn't read twice. A live region that mounts with its text already in it is often not announced.
- **Easy to dismiss.** Anything that pops up over the page closes by itself after a few seconds, and sooner on Escape, a tap anywhere else, a tap on the egg, or its ✕ (`<EggClose>`). `useEggDismiss()` (`components/ui/eggs/use-egg-dismiss.ts`) does all of that and plays the exit animation before unmounting; use it rather than a bare timer.
- **Animate in and out.** Pop bubbles in and fade, sink or duck them out with the shared classes in `components/ui/eggs/egg-motion.module.css`. They animate only opacity and the `scale`/`translate` properties, so they stack on an egg's own `transform`; use `.leaving` (not `.sink`) on elements placed with Tailwind's translate utilities.
- **Reduced motion** gets the message without the movement (exits become a plain fade).
- **No cost until found.** Images load on the first tap (wait for `onLoad` before animating), heavy code loads with `next/dynamic`, and nothing runs on page load.
- **Phones.** Fixed cards stay within `max-w-[calc(100vw-2rem)]` and above `env(safe-area-inset-bottom)`, and stay small on a laptop too.
- Fire `trackEvent("easter_egg", { name, trigger })` once per opening.

### SEO & AI Discoverability 🤖

- `generateMetadata()` on every page
- JSON-LD: Person (with employer, alumni, knowsAbout), WebSite, BlogPosting, BreadcrumbList
- `/llms.txt` — structured text for AI agents. The bio, offers and links are hand-written in `content/llms.md`; `app/llms.txt/route.ts` fills in a "Recent Writing" list of the newest posts at build time (`lib/llms-txt.ts`), so new posts show up without editing it. It also fills in "Book a Call (for AI agents)" from `lib/offers.ts`: steps that point agents at Cal.com's Markdown booking docs (`cal.com/francescoronel/<event>.md`, with a public no-key slots request) and send the person to the booking page to pay, since paid calls can't be finished through the API
- `/llms-full.txt` — every essay in full; `/posts/<slug>.md` — any post as Markdown
- `/for-llms` — LLM-readable page with full bio, experience, skills, posts
- **Share cards**: every post and `/speaking` get a generated 1200x630 JPEG from their `opengraph-image.tsx`, drawn by `components/og/share-card.tsx` (helpers in `lib/share-card.ts`). Post cards render on the first request and are cached after that, not at build time (drawing all of them took two thirds of the build). A post shows its featured image whole, over a blurred copy of itself; posts without one, or whose image is too small to scale up, and `/speaking` get a title card (title, headshot, brick accent). X falls back to og:image, so there is no `twitter-image`. Those pages pass `ogImage: false` to `buildMetadata()`. Other pages use `pageOgImage()` for a file in `public/images/og/`, which must be exactly 1200x630 (`lib/metadata.test.ts` checks), or a plain URL, which is declared without a size so LinkedIn and X don't crop it wrongly
- `robots.ts` allows every crawler and names the AI ones (OpenAI, Claude, Perplexity, Amazon, Apple, Google-Extended, DuckAssistBot). A crawler that matches a named group skips the `*` group, so each group repeats the disallow list
- `sitemap.ts` lists every indexable page. `lastmod` comes from post dates, never the build time (search engines stop trusting a lastmod that always moves), so pages with no real date leave it out. Leave noindex pages out
- **IndexNow**: on each push to main that adds, edits or deletes a post or talk, `.github/workflows/indexnow.yml` runs `scripts/indexnow.js`, which waits for the deploy and pings IndexNow with those pages plus `/` and `/posts`. That reaches Bing (which also feeds DuckDuckGo, Copilot and ChatGPT search), Yandex, Naver, Seznam and Yep in minutes; Google reads the sitemap instead. The key file `public/<key>.txt` must stay in place (`scripts/indexnow.test.ts` checks). Run the workflow by hand to ping any page

## Key Files 📁

| File | Purpose |
|---|---|
| `lib/content.ts` | All content loading functions (blog posts, JSON data, cross-references) |
| `lib/metadata.ts` | Site config, `buildMetadata()` helper |
| `lib/sanitize-mdx.ts` | Escapes `<` in MDX content |
| `lib/link-previews.ts` | Link preview cache lookup, bare-URL detection and the `<head>`-only fetcher behind `npm run links:refresh` |
| `components/mdx/mdx-components.tsx` | Custom MDX components (images, links, callouts). Put desktop and phone screenshots of a page in `<DeviceShots>` so they sit side by side |
| `components/ui/pagefind-search.tsx` | Pagefind search component (lazy-loaded) |
| `next.config.ts` | Image remote patterns, redirects |
| `design-tokens/tokens.json` | Source of truth for colors (light and `.dark` graphite), fonts, spacing and radii. `npm run tokens` writes them into `app/globals.css` |
| `lib/design-tokens.ts` | Renders tokens.json to CSS for `npm run tokens`, and feeds the `/design-system` swatches |
| `app/globals.css` | Tailwind v4 setup, fonts and global styles. Its token variables sit in a generated block between `BEGIN/END GENERATED TOKENS` comments |
| `e2e/agent-indexing.spec.ts` | Every sitemap URL opens and isn't noindex, JSON-LD parses everywhere, llms.txt site links open, and the home, post and org pages have the structured data Google needs |
| `scripts/check-images.js` | Every image posts and `content/*.json` show loads (run by `check-broken-links.yml`). Local files must also be real images, not saved web pages |
| `e2e/page-weight.spec.ts` | Page weight budgets (JS, CSS, fonts, images, total) for key pages at phone size. Raise a budget in the same PR when a page has to grow |
| `lighthouserc.json` | Config for `npm run lighthouse` only (0.75 perf, 0.9 a11y, 0.85 best practices, 0.95 SEO). The real gate is `web-quality` in `pr.yml`, run over HTTP/2: on a simulated phone performance 0.9 and everything else 1.0, on desktop 1.0 in every category, split into parallel shards |

## Where Things Live 🗂️

| Path | What's there |
|---|---|
| `app/` | App Router pages, route handlers, `layout.tsx`, `globals.css`, metadata routes |
| `components/layout/` | Site chrome: nav, footer, analytics, JSON-LD, theme provider |
| `components/sections/` | Page sections composed by pages (hero, CTAs, previews) |
| `components/ui/` | Reusable UI pieces; files marked `"use client"` (including every `*-client.tsx`) are client components |
| `components/mdx/` | MDX component overrides |
| `lib/` | Content loading, metadata, types, helpers (no React) |
| `content/posts/` | Blog posts (MDX). Written content, © Frances: don't rewrite posts unless asked |
| `content/*.json` | Structured data (experience, orgs, testimonials, ...) |
| `content/talks/` | Slide decks shown at `/talks/<slug>` (see Slides) |
| `content/llms.md` | Hand-written part of `/llms.txt` (bio, flagship posts, offers, links); keep the `<!-- recent-writing -->` marker |
| `design-tokens/` | `tokens.json`, the design token source of truth (see Design Tokens) |
| `public/` | Static assets and fonts |
| `e2e/` | Playwright specs |
| `.storybook/` | Storybook config; stories sit next to their components |
| `scripts/` | Scripts that CI, `package.json` or a scheduled job runs (`build-search-index.mjs`, `crosspost-*.js`, `fresh-posts.js`, `bluesky-backlog.js`, `notify-slack.js`, `indexnow.js`, `check-broken-links.js`, `suggest-page-updates.js`, `sync-claude-config.mjs`, `agent-judge.mjs`), maintenance tools you run by hand (`sync-github-projects.js`, `audit-orgs.js`, `validate-orgs.js`, `generate-project-mdx.js`, `make-card-logo.mjs`) and `dedup-redirects.json`, which `next.config.ts` imports |
| `scripts/migrations/` | One-off scripts from the Webflow/WordPress/Hugo move and the blob store migration. Kept for reference; don't run them, they rewrite content and blob storage |
| `content/claude-config/` | Generated by `scripts/sync-claude-config.mjs` from Frances's local Claude Code setup for the `/uses` page. Not instructions for this repo; don't edit by hand |
| `.claude/skills/` | Project skills, invoked as `/name` (see Custom Slash Commands) |
| `.claude/hooks/` | Hook scripts wired in `.claude/settings.json`: dependency install on cloud session start, a guard that blocks migrations and edits to generated, lock and env files, and ESLint `--fix` on edited `.ts`/`.tsx` |

## Before Opening a PR ✅

- Run `npm run lint`, `npm run typecheck` and `npm run test:coverage`. Run `npm run build` when you touch routing, `next.config.ts`, content loading or MDX.
- New components (anything in `components/`) need two things, which `lib/component-rules.test.ts` checks: a `<name>.stories.tsx` next to them with a dark mode story (`globals: { darkMode: "dark" }`), and colors that work in dark mode: semantic tokens (`bg-surface-raised`, `text-ink`, `text-ink-muted`, `border-line`, `text-brand`) or a `dark:` class for every raw palette color. Older components without either are listed in that test; the lists only get shorter.
- Track repo work in GitHub issues, never in a backlog or TODO file.
- Keep PRs to one concern. Workflows come from [FrancesCoronel/workflows](https://github.com/FrancesCoronel/workflows); don't copy that logic into this repo.
- When you rename a script or move a file, run `npm run docs:check`. README.md stays evergreen: no versions, counts or feature lists, just links to the file that owns each fact.
- Don't add em dashes to site copy (see `content/claude-config/memory/feedback_em_dash.md`).
- Write the PR body with the headings in `.github/PULL_REQUEST_TEMPLATE.md` (agents opening PRs through the API don't get it filled in for them). Keep any attribution lines your instructions put first. Say what the diff can't: why, what visitors notice, what to look at. Don't list changed files or restate the code, and don't tick off checks CI already runs.
- Every PR has before and after screenshots, including CI, test and docs PRs (show the output or rendered doc that changed).

### Merging a PR 🔀

The ruleset on `main` requires the branch to be up to date and the required checks to pass, but admins can bypass it, and agents merge with Frances's admin rights. A PR whose checks ran against an older `main` can then merge and turn `main` red when a rule added in the meantime fails on its files (PR #469 merged after #474 added the card-image post check). So agents never merge on a green check alone:
- Run `npm run pr:ready -- <number>` (`scripts/pr-merge-check.js`) right before merging. It fails when the branch is behind `main`, or when any check the ruleset requires hasn't passed on the PR's latest commit
- Behind? Merge `main` in (`gh api -X PUT repos/FrancesCoronel/francescoronel.com/pulls/<number>/update-branch`, or merge it locally and push), wait for the checks, run it again. Never merge with `--admin` or another bypass to skip it
- A clean git merge can still break a post: two PRs that each add the same frontmatter key leave it twice, which fails the YAML parse. After merging `main` in by hand, read the frontmatter of any post both sides touched
- Merge with the head SHA you checked (`gh api -X PUT .../pulls/<number>/merge -f merge_method=squash -f sha=<head sha>`), so a push in between makes the merge fail instead of slipping through

### Screenshots in PRs 🖼️

- Before from production (`https://www.francescoronel.com`), after from the PR's Vercel preview or a local `npm run build && npm run start`. Same page, scroll position and viewport in both: phone 390×844 and desktop 1280×800, plus dark mode when colors, backgrounds or images change. Shoot the part that changed, not the whole page.
- Humans: paste or drag the images into the PR description on GitHub.
- Agents: GitHub has no API to attach images, so upload each one with `/api/social-upload` (see Image Hosting) using a `pr-` name, like `?name=pr-discussion-after-phone-dark`, and embed the returned URL in a table: `| | Before | After |`. Send `-H "content-type: application/octet-stream"` with the upload (curl's default form type makes Vercel reject some PNGs with a 400) and keep each file under 4 MB. Don't commit screenshots to `main`.
- No upload token in your environment (the upload returns 401)? Commit the images on the PR branch in a commit of their own, embed them by that commit's SHA (`https://raw.githubusercontent.com/FrancesCoronel/francescoronel.com/<sha>/<path>`), then delete them in the next commit. Squash merge that PR (the usual way here) so they never reach `main`.

## Visual Regression 📸

`e2e/visual.spec.ts` compares key pages (light and dark, desktop and phone) with the baselines in `e2e/visual.spec.ts-snapshots/`, in the `Visual regression` job of `e2e.yml`. It runs in the `mcr.microsoft.com/playwright` Docker image, since fonts render differently elsewhere, so never make baselines on your own machine
- A page that changes by more than 1% of its pixels fails; the `visual-diffs` artifact has expected, actual and diff images
- To accept an intentional change (or add a new screenshot), add the `update-visual-baselines` label to the PR. `visual-baselines.yml` commits the new baselines and re-runs the PR checks
- Keep the Docker image tag in both workflows equal to the installed `@playwright/test` version

`e2e/a11y.spec.ts` is the axe gate: zero WCAG AA violations in light and dark mode, at desktop and phone sizes, on the same pages as the `web-quality` Lighthouse gate in `pr.yml`. Keep the two lists in step.

## Commands 💻

```bash
npm ci                   # install (npm only; package-lock.json is the lockfile)
npm run dev              # start dev server
npm run build            # build + pagefind index (postbuild)
npm run start            # serve production build
npm run lint             # eslint
npm run typecheck        # tsc --noEmit
npm run lint:md          # markdownlint on content/posts
npm run deck:import      # turn a slide deck PDF into /talks/<slug> (see Slides)
npm run card:logo -- <s> # brand logo card cover in public/images/card-logos/ (see Card Images)
npm run pr:ready -- <n>  # is PR <n> up to date with main and green on its required checks? (see Merging a PR)
npm run links:refresh    # cache preview cards for new bare URLs in posts (content/link-previews.json)
npm run tokens           # regenerate the token variables in app/globals.css from design-tokens/tokens.json
npm run docs:check       # README, AGENTS.md and CONTRIBUTING.md still match package.json and the file tree
npm run test:coverage    # Vitest unit tests with coverage (CI enforces the floor)
npm run test:e2e         # Playwright; starts `npm run start`, so run `npm run build` first
npm run lighthouse       # run lighthouse CI (uses lighthouserc.json)
npm run lighthouse:local # single-page lighthouse report (HTML output)
npm run audit:full       # unlighthouse full-site audit (crawls all pages)
npm run storybook        # launch Storybook dev server (port 6006)
npm run build-storybook  # build static Storybook
npm run test:storybook   # run Vitest component tests via addon-vitest
npm run chromatic        # upload to Chromatic for visual regression
```

## Blog Publishing Workflow ✍🏽

### Writing (iA Writer)

**Mac:** Open iA Writer → Library → Add Location → select `content/posts/` inside this repo. New posts appear immediately in the file system.

**Android:** Use [Working Copy](https://workingcopyapp.com/) to clone the repo, then in iA Writer → Library → Add Location → Working Copy. After writing, open Working Copy to commit and push.

### From draft to live

1. **Write** in iA Writer — save as `content/posts/<slug>.mdx`
2. **Tell Claude** (phone or desktop): _"Here's my new post at `content/posts/<slug>.mdx` — set it up for publication"_
   - Claude will (`/publish-post`): fill missing frontmatter (excerpt, slug, date), suggest categories/tags, upload any local images to Vercel Blob, ensure MDX is valid
3. **Commit** with `/commit`
4. **Deploy** with `/deploy` (pushes to main → Vercel auto-deploys)
5. **Cross-post** automatically fires via `.github/workflows/crosspost.yml` on push to main for newly added `content/posts/*.mdx` files → dev.to, a Bluesky post, and Buffer drafts for LinkedIn and Substack
   - A one-line Slack note links the new post
   - Only posts dated in the last 14 days count as new (`scripts/fresh-posts.js`). Older posts imported into the archive skip dev.to, Buffer, Slack and the newsletter draft, and wait in a Bluesky queue instead: `.github/workflows/bluesky-backlog.yml` posts one a day (`scripts/bluesky-backlog.js`, posts added from its `BACKLOG_START` on, skipping any her Bluesky feed already links). Run a workflow by hand to share an older post anywhere else

### Cross-posting setup

Each platform is skipped when its secret isn't set, and one failing doesn't block the others. Set `crosspost: false` in a post's frontmatter to skip it everywhere. To skip one Buffer network, set it to false, e.g. `linkedin: false` for a post you already shared on LinkedIn before blogging it (the Substack draft still goes out). To retry a post, run the **Cross-post new posts** workflow by hand (Actions → Run workflow) with the post's path, and pick only the platform that failed (the others would get a duplicate). Image paths like `/images/...` are turned into full site URLs before sending (`scripts/site-url.js`).

**dev.to**
- Secret: `DEVTO_API_KEY` (dev.to → Settings → Extensions → DEV Community API Keys)
- Script: `scripts/crosspost-devto.js` — strips MDX syntax, sets canonical URL, maps tags

**Bluesky**
- Secret: `BLUESKY_APP_PASSWORD` (bsky.app → Settings → Privacy and security → App passwords). Optional variable `BLUESKY_HANDLE` (default `francescoronel.bsky.social`)
- Script: `scripts/crosspost-bluesky.js` — waits for the post to go live, then posts the intro (`social:` or the excerpt) plus the full post URL with a link card and the featured image as its thumbnail. Posts right away, no draft step, so its replies show under the blog post
- Preview without posting: `node scripts/crosspost-bluesky.js content/posts/<slug>.mdx --dry-run`

**LinkedIn and Substack (via Buffer)**
- Secret: `BUFFER_API_KEY` (publish.buffer.com/settings/api); connect the channels in Buffer once
- Optional variables: `BUFFER_SERVICES` (default `linkedin,substack`; the repo variable overrides it), `BUFFER_MODE` (`draft` by default; `queue` to skip review)
- Script: `scripts/crosspost-social.js` — writes a per-network post (title + excerpt + link, fit to each character limit); add `social: "..."` to frontmatter to use custom intro text instead of the excerpt
- Attaches the post's `featuredImage` (as a full URL, title as alt text) when it has one; Substack posts go out as Notes, kept to 500 characters
- Preview without posting (also prints the image URL): `node scripts/crosspost-social.js content/posts/<slug>.mdx --dry-run`

**Slack note**
- Secret: `SLACK_WEBHOOK_URL` (a Slack incoming webhook to the channel or DM you want)
- Script: `scripts/notify-slack.js` — posts one line with the new post's title and link

### Contact Form

`/contact` posts to `/api/contact` (`app/api/contact/route.ts`), which emails Frances through Resend with reply-to the sender. It reuses `RESEND_API_KEY`, `RESEND_FROM` and `INVITE_TO_EMAIL` from the invite form, and sends no auto-reply. Topics, validation and the pitch check live in `lib/contact.ts`, shared by the form and the route; the email is `lib/emails/contact.ts`.
- **Topics**: a required "What's this about?" radio group. Speaking points at the invite form and coaching at `/mentoring`, and both still send. "Cofounder, project or referral" and "Guest post, link or sponsorship" show a note and turn Send off, and the route refuses them too (422). The note sits in an `aria-live` region so screen readers hear it when the topic changes
- **Spam traps**: a hidden `website` honeypot, a 3-second fill time (the form waits out the rest before sending, so a fast typist is never dropped) and 3 sent messages per IP per 10 minutes (invalid messages and bot hits don't count). Bots get a normal success. Each hit logs one `contact_form_blocked` line with only its `reason` (`honeypot`, `too_fast`, `rate_limited`), so Vercel's logs can count them
- **Likely pitches** (`isLikelyPitch()`: guest post or contribution, sponsored, link insert, link exchange, dofollow, or "article" within a few words of contribute, publish, feature, idea or suggestion) are never dropped. Their subject starts with `[Likely pitch]` for a Gmail filter. "Article" on its own doesn't flag a message
- Email format is checked in the browser and on the server, since the form uses `noValidate`. Resend failures and missing env vars go to Sentry

### Mentee Portal

`/mentoring/portal` lets anyone who booked a call on cal.com sign in and see their calls. There are no accounts or passwords and nothing is stored:
- **Sign-in**: the form posts an email to `/api/portal/sign-in`. Only an address with a Cal.com booking gets an email (from `RESEND_FROM`) with a link to `/mentoring/portal/sign-in?token=...` that works for 30 minutes. Every address gets the same "check your inbox" answer at the same speed: the booking lookup and the email run in `after()`, once the answer is sent, and their failures go to Sentry. That page asks for a click (mail scanners prefetch links), which posts to `/api/portal/session` and sets a 7-day HttpOnly `mentee_session` cookie. Tokens are signed like the newsletter's (`lib/portal-auth.ts`), keyed only by `MENTEE_PORTAL_SECRET` (32+ characters, e.g. `openssl rand -hex 32`), never by another service's key; without it the portal stays closed. Changing it signs everyone out
- **Calls**: `lib/mentee-sessions.ts` reads Cal.com's v2 bookings with `CAL_COM_API_KEY` and `attendeeEmail`, then checks the attendee again itself and keeps only bookings Frances hosts (her API key also sees calls she booked on other people's pages). Upcoming calls get the Meet link and cal.com's reschedule and cancel pages; times show in the time zone the mentee booked in
- **Counts and prepaid calls**: the header shows how many calls they've booked (not cancelled) and, for anyone who bought a package through a Stripe payment link, how many prepaid calls are left (`lib/mentoring-credits.ts`). Calls bought come live from Stripe's Checkout Sessions, matched to the email without regard to case, with `STRIPE_READ_KEY`, a restricted key with only Checkout Sessions read access. Calls used are the prepaid Cal.com bookings (event types 995711 and 995648) that weren't cancelled. A new package link goes in `PACKAGE_LINKS`. Without the key, or when Stripe or Cal.com fails, the prepaid count is left out rather than shown wrong. Refunds aren't subtracted, and a package bought with a different email than the bookings won't match
- **Gemini notes**: past calls show the Summary and Next steps of the matching "Notes by Gemini" doc from Frances's Drive (`lib/gemini-notes.ts`), never the transcript or details. The doc is found by owner, creation time and a name that starts with the Cal.com booking title. Access is a Google Cloud service account (project `frances-coronel`) that sees only what Frances shares with it: an hourly Apps Script on her account ("Share mentoring notes with portal") shares each "Mentoring Call ... Notes by Gemini" doc with it as a Viewer, since Meet saves each call's notes in its own folder; her account's Advanced Protection blocks unverified OAuth apps from Drive, and the Meet scope is restricted, so a refresh token won't work. Needs `GOOGLE_SERVICE_ACCOUNT_KEY` (the downloaded JSON key file pasted as is, or its `private_key` plus `GOOGLE_SERVICE_ACCOUNT_EMAIL`) and `GOOGLE_NOTES_OWNER` (her Google email; only docs she owns count). A call links the doc itself ("Open the full notes in Google Docs") only when Frances already shared it with that mentee's email or with anyone who has the link, read from the doc's Drive permissions, so nobody lands on Google's "Request access" page. Without them, calls show with no notes
- **Preview with sample data:** open `/mentoring/portal?demo=1` on a preview deployment or local build to see the signed-in page with made-up calls, notes and prepaid credits (`lib/portal-mock.ts`), without signing in or calling any API. Production ignores it
- The repo is public: tests use made-up mentees and notes, never real ones

### Copy Check

`.github/workflows/copy-check.yml` runs once per PR, when it's opened ready for review or marked ready (drafts, bots and forks are skipped), on PRs that touch `content/` or page and component `.tsx` files. `scripts/agent-judge.mjs` sends the PR description and the copy the PR adds to Claude Opus 5.6 with a rubric that lives only in the `AGENT_JUDGE_RUBRIC` secret, and leaves one comment, updated in place. It never fails the job, so it can't block a merge. Run it again by hand from Actions with a PR number.
- **Secrets**: `AGENT_JUDGE_API_KEY` (an Anthropic API key with a monthly spend limit), `AGENT_JUDGE_RUBRIC`, optional `AGENT_JUDGE_PRIVATE_RULES` and `AGENT_JUDGE_SLACK_WEBHOOK_URL` (a Slack webhook to a channel only people Frances trusts can read; it can be the same channel as `SLACK_WEBHOOK_URL`). Without the key or the rubric it logs one line and does nothing
- **Public by design**: PR comments and Actions logs on this repo are public. Findings under the rule numbers in `AGENT_JUDGE_PRIVATE_RULES` (every rule when unset) show in the comment only as "N other notes were sent privately", the same words for every rule, with the details sent to that webhook. Logs show token and finding counts, never what the model wrote. Keep the rubric out of the repo, PRs and comments
- The workflow runs `main`'s copy of the script and installs only the Anthropic SDK beside it, so a PR can't change what runs with the secrets

### Newsletter

Resend is wired up with double opt-in. Signing up on the site (`POST /api/newsletter`) stores nothing: it emails a confirmation link from `RESEND_FROM` (`lib/emails/newsletter-confirm.ts`). The link opens `/newsletter/confirmed?token=...`, which only checks the token and shows a "Yes, subscribe me" button. Pressing it (a plain form `POST /api/newsletter/confirm`) adds the address as a Resend contact in the `RESEND_SEGMENT_ID` segment (or resubscribes an existing contact), pings Slack for new subscribers, and redirects to `/newsletter/confirmed` (`?status=invalid` for a bad or expired link, `?status=error` when Resend fails)
- Opening the link must stay side-effect free: mail providers' link scanners prefetch every URL in an email, so a link that subscribed on open would sign people up without them clicking. `GET /api/newsletter/confirm` (in links sent before this change) only redirects to the page with the same token
- The link carries a stateless signed token (`lib/newsletter-token.ts`: the email and a 7-day expiry, HMAC-SHA256). The key is `NEWSLETTER_CONFIRM_SECRET` when set, otherwise derived from `RESEND_API_KEY`, so no extra env var is required. Changing either one voids links already sent
- The link uses the signup request's own origin, so preview deployments confirm against themselves
- **Spam traps on signup**: a hidden `website` honeypot, a 2-second fill time from when the form loads (a missing one counts as too fast), 3 signups per IP per minute, and one confirmation email per address per 10 minutes (a failed send frees the address for a retry). Bots get a normal success; a repeat address is told to check spam. Each hit logs one `newsletter_signup_blocked` line with only its `reason` (`honeypot`, `too_fast`, `rate_limited`, `repeat_address`). The limits are kept in memory per server instance, so they are best-effort; a Vercel Firewall rule is the firm limit
- Visitors see a generic error when Resend fails; Resend's message, and missing env vars, go to Sentry (Resend 5xx and network failures as errors, its 4xx as warnings, so visitors can't trip the error alerts)
- Requires `RESEND_API_KEY` and `RESEND_FROM` (signup returns 500 without them); `RESEND_SEGMENT_ID` and `NEWSLETTER_CONFIRM_SECRET` are optional

When a new post lands on main, `.github/workflows/newsletter-broadcast.yml` runs `scripts/newsletter-broadcast.js`, waits for the post to go live, and creates a **draft** broadcast in Resend (title, excerpt, featured image, link) — review and send it from the [Resend dashboard](https://resend.com/broadcasts)
- Requires secrets: `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `RESEND_FROM` (a sender on a verified domain)

`.github/workflows/newsletter-e2e.yml` checks the whole signup path every Monday: `e2e/newsletter-live.spec.ts` subscribes on the live site (waiting out the fill time) with a `delivered+e2e-<timestamp>@resend.dev` address, finds the confirmation email through the Resend API (`GET /emails`, then `GET /emails/{id}` for its HTML), checks no contact exists yet, opens the confirm link, checks the confirm page and that there's still no contact, presses "Yes, subscribe me" and checks the confirmed page, then polls until the contact is in the `RESEND_SEGMENT_ID` segment, and deletes it. The confirm route skips the Slack ping for `@resend.dev` addresses. `RESEND_API_KEY` there needs full access (it reads sent emails and contacts)
- Run it by hand: Actions → **Newsletter signup (live)** → Run workflow (optionally with another site URL)
- Locally: `NEWSLETTER_E2E_URL=https://www.francescoronel.com RESEND_API_KEY=... RESEND_SEGMENT_ID=... npx playwright test --config playwright.newsletter.config.ts`. Without `NEWSLETTER_E2E_URL` and `RESEND_API_KEY` it skips, and `npm run test:e2e` never runs it

## Custom Slash Commands 🔧

Skills in `.claude/skills/<name>/SKILL.md`, invoked with `/name`. Claude only runs `/commit` and `/deploy` when you ask.

- `/publish-post <path>`: prepare a post Frances wrote for publication (frontmatter, taxonomy, Blob images, `lint:md` and build) and open a PR
- `/draft-post <url-or-notes>`: fetch source material (artifact URL, notes, outline) and write a complete MDX blog post with full body, excerpt, and metadata
- `/new-post`: scaffold an empty MDX blog post with frontmatter template (use `/draft-post` if you have source material)
- `/deploy`: build + push to trigger Vercel deployment
- `/commit`: conventional commit (`feat`, `fix`, `content`, `chore`, `ci`, `docs`)
- `/audit`: run Lighthouse and axe locally against the `pr.yml` thresholds

Repo skills don't load in Claude Code Project threads, so their key rules also live here: no em dashes and 🏽 skin tone in post copy, categories/tags/organizations come from `content/*.json`, images go to Vercel Blob.

## Design Tokens 🎨

Colors follow a **teal/charcoal + linen/brick red** palette (Frances Coronel Design System). `design-tokens/tokens.json` is the single source of truth for every color (the light palette and the `.dark` graphite palette), font, spacing and radius token. `npm run tokens` generates the `@theme`, `:root` and `.dark` variables in `app/globals.css` between the `BEGIN GENERATED TOKENS` / `END GENERATED TOKENS` comments, and `/design-system` reads its swatches from the same file.

**Rule:** any color, font, spacing or radius change goes through `design-tokens/tokens.json` and `npm run tokens`, never by editing the values in `app/globals.css` directly. `app/design-system/tokens.test.ts` fails CI when the two disagree or a token variable is defined outside the generated block. `npm run tokens -- --check` runs the same comparison without writing.

What the tokens are for:
- `navy-50` through `navy-950` — teal-charcoal ramp for text, backgrounds, and dark surfaces
- `horchata-50` through `horchata-500` — linen/warm neutral ramp for warm backgrounds and borders
- `horchata-600` through `horchata-950` — one brick red hue for accent, links, and CTAs
- Accent (links, labels, CTAs): `horchata-700` / `accent` (#9e2b25, brick red). Primary buttons are `bg-horchata-700` with white text
- Dark-mode accent: `accent-light` (#f0b0a8 brick tint in light mode; `.dark` turns it into brick red #e5534b) — the brick ramp (`horchata-600`+) fails WCAG AA on every navy surface, so any `text-horchata-600`–`900` needs a dark override: `dark:text-accent-light` for red labels, `dark:text-horchata-400` for links. Dark-mode primary buttons are `dark:bg-accent-light dark:text-navy-950 dark:hover:bg-accent-pale`
- Light mode bg: `horchata-50` (#f9f5f3), warm section bg: `horchata-100` (#f0ebe9)
- Dark mode bg: graphite `#0f1012`. `.dark` remaps `navy-300` through `navy-950` to a graphite ramp (page `navy-900` #0f1012, cards `navy-800` #18191c, alternating sections `navy-950` #08090a, borders `navy-700` #26282c) and `horchata-100` through `500` to neutral grays for text
- Primary ink (light mode): `navy-900` (#253137, teal charcoal). Dark mode ink is `horchata-100` (#f4f5f6)
- **Semantic tokens** flip with the theme on their own, so they need no `dark:` pair: `surface`, `surface-muted`, `surface-raised`, `ink`, `ink-muted`, `line`, `brand`, `brand-fill`, `on-brand` (e.g. `bg-surface-raised text-ink border-line`). Prefer them in new code; older code still uses the raw ramps with `dark:` pairs
- **Status colors** also flip on their own: `success` (green), `info` (teal), `warning` (ochre), `danger` (brick), each with a `-soft` background (`bg-success-soft text-success`). They are also the three category hues (open source, hackathon, podcast). Don't use Tailwind's stock green, blue, purple or red

## Image Hosting 🖼️

All new images must be uploaded to Vercel Blob storage before use. Never reference external image CDNs (AWS S3, Webflow CDN, imgix, etc.) directly.

**No Blob token (cloud or phone sessions):** commit the image under `public/images/<folder>/` and reference it as `/images/<folder>/<file>` in the post. On a branch push, `.github/workflows/upload-post-images.yml` runs `scripts/upload-post-images.js`, which uploads new images that posts reference, swaps in the Blob URLs and removes the local copies. It strips GPS and other camera metadata first (`scripts/strip-image-metadata.js`, lossless, keeps JPEG orientation), then sends each image through the site's `/api/social-upload` route with `?folder=`, so the workflow needs only the `SOCIAL_UPLOAD_TOKEN` repo secret, never a Blob token. PNG, JPEG, GIF and WebP up to 4 MB; top-level images land in `static/`. The image still sits in the branch's git history with its metadata, so for a phone photo taken at home, strip it before committing. Pull before editing again, since the workflow pushes a commit to the branch.

**Blob credentials:** server code authenticates through `lib/blob-auth.ts`: Vercel OIDC (the store ID Vercel adds when the store connection is upgraded to OIDC) when present, otherwise the read-write token. Never hardcode a Blob token in a file, including one-off scripts: a token in git history is public for good, even after the file is deleted. Use `vercel env pull` and `--env-file=.env.local` instead.

**Older images with GPS:** `scripts/strip-blob-image-metadata.js` reports (or with `--fix` replaces) Blob images that still have GPS, and PDFs with GPS photos or author fields. Run it locally after `vercel env pull`; the **Strip location from Blob images** workflow only works while the store still has a read-write token.

**Store ID:** `store_GZQhCZL3EhDy3Foa`
**Public base URL:** `https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/`

**Upload a new image:** use the upload route below (`?folder=<folder>` for post images). From a local machine with `vercel env pull` done, the SDK also works over OIDC:
```bash
node --env-file=.env.local -e "
const { put } = require('@vercel/blob');
const fs = require('fs');
async function main() {
  const buf = fs.readFileSync('/path/to/image.png');
  const blob = await put('folder/filename.png', buf, { access: 'public', contentType: 'image/png', addRandomSuffix: true, storeId: process.env.IMAGES_BLOB_STORE_ID || process.env.BLOB_STORE_ID });
  console.log(blob.url);
}
main();
"
```

**Social media graphics and clips (for Buffer posts):** `POST /api/social-upload` stores an image or short video in the `social/` folder and returns its public Blob URL, so a Claude session never needs the Blob token. Pass that URL to Buffer as the post's image asset.

```bash
curl -sS -X POST "https://francescoronel.com/api/social-upload?name=my-graphic" -H "x-upload-token: $SOCIAL_UPLOAD_TOKEN" --data-binary @my-graphic.png
```

- Response: `{ "url": "https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/social/<date>-my-graphic-<suffix>.png", ... }`
- PNG, JPEG, GIF, WebP, MP4, MOV or WebM (checked from the file's bytes), 4 MB at most, since Vercel rejects bigger request bodies. Re-encode a clip to fit first, for example `ffmpeg -i in.mp4 -c:v libx264 -preset veryfast -b:v 2M -maxrate 2.2M -bufsize 4M -c:a aac -b:a 96k -movflags +faststart out.mp4` (about 15 seconds at 1080p)
- Needs `SOCIAL_UPLOAD_TOKEN` in the Vercel project's env. In a Claude Code cloud session the token is a network secret for `francescoronel.com` that the proxy adds as the `x-upload-token` header; send any placeholder value for it and never ask for the real one in chat
- On a local machine, read the token from a private file (`-H "x-upload-token: $(cat ~/.social-upload-token)"`) and have Frances run the command. Don't route it through the clipboard, since copying the next command replaces it
- Blob credentials come from `lib/blob-auth.ts`: OIDC via the store ID once the `francescoronel-images` store connection (prefix `IMAGES`) is upgraded, otherwise `IMAGES_BLOB_READ_WRITE_TOKEN`, then `BLOB_READ_WRITE_TOKEN`. The project's unprefixed `BLOB_READ_WRITE_TOKEN` was left over from the store deleted in the blob migration, so don't rely on it in new server code
- `?folder=speaking` (lowercase, up to three levels) puts the file in that folder without the date prefix; the upload workflow uses this for post images
- Errors: `503` means `SOCIAL_UPLOAD_TOKEN` or the Blob token is missing from the deployment, `401` a wrong or missing `x-upload-token`, `413` over 4 MB, `415` not an image or video, `502` the Blob upload itself failed (read the cause with `vercel logs --environment production --scope latina-dev -q social-upload`)
- Code: `app/api/social-upload/route.ts`

Setting or rotating `SOCIAL_UPLOAD_TOKEN` (Vercel team `latina-dev`, project `francescoronel`; run `vercel link` once per checkout). Vercel hides a Secret after saving, so keep the value in the file until it's also saved as the cloud network secret or in a password manager:

```bash
printf %s "$(openssl rand -hex 32)" > ~/.social-upload-token && chmod 600 ~/.social-upload-token
vercel env rm SOCIAL_UPLOAD_TOKEN production -y   # only when replacing an existing value
vercel env add SOCIAL_UPLOAD_TOKEN production --sensitive < ~/.social-upload-token
vercel redeploy <latest production deployment URL> --environment production --scope latina-dev
```

An env change only reaches the endpoint after a production redeploy. Use `vercel redeploy`, not `vercel --prod`, which would deploy whatever is checked out locally.

Folder conventions:
- `social/` — social media graphics uploaded through `/api/social-upload`
- `speaking/` — speaking event photos
- `awards/` — award images
- `projects/` — project screenshots/logos
- `static/` — general site assets

## Emoji Skin Tone 🏽

Always use **medium-brown skin tone** (🏽, modifier U+1F3FD) for ANY emoji that supports a skin tone modifier. This includes ALL hand gestures, body parts, and person/people emoji. Never use default yellow/generic, light, medium-light, medium-dark, or dark skin tones.

**Applies to:** ✍🏽 👋🏽 🤝🏽 👊🏽 ✌🏽 💪🏽 👍🏽 👎🏽 👏🏽 🙌🏽 🙏🏽 💅🏽 ✋🏽 🤚🏽 🖐🏽 👌🏽 🤞🏽 🤟🏽 🤘🏽 🤙🏽 🫶🏽 🫱🏽 🫲🏽 👈🏽 👉🏽 👆🏽 👇🏽 ☝🏽 ✊🏽 🤜🏽 🤛🏽 👐🏽 🤲🏽 and all person/face emoji (👩🏽‍💻 👩🏽‍🏫 👩🏽‍💼 🧑🏽‍💻 etc.)

**Rule:** Before writing any emoji, check if it supports skin tone. If yes, always append 🏽. No exceptions.

## Conventions 📐

- All pages use `max-w-[var(--container-max)]` (1200px) with `px-6` padding
- Section headings use uppercase tracking-widest labels above the main heading
- Shared components in `components/ui/`: `<Button>` / `<ButtonLink>` (or `buttonClasses()`), `<Badge tone>`, `<Card>` (or `cardClasses`) and `<SectionHeader>`. Use them in new code instead of copying class strings
- Cards: `<Card>`, which is `rounded-2xl border border-line bg-surface-raised` (white on linen, navy-800 in dark mode)
- Links: `text-horchata-600 hover:text-horchata-800` styling
- Nav has active page detection via `usePathname()`
- Testimonial cards truncate to 280 chars with "Read more" expand/collapse
- Blog uses Pagefind for full-text search + client-side category filtering + pagination (18 per page). On `/posts` a sticky year row (`components/ui/year-scrubber.tsx`) jumps to the page and card where a year starts

## Section Header Format 🏷️

Every section must have BOTH a subheader label AND an emoji in the main heading. No exceptions.

Use `<SectionHeader label="Events" title="Speaking 🎤" />` (`size` sm, md or lg, `as` h2 by default). It renders the markup below:

```tsx
<p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
  Events                          {/* short category label, no emoji */}
</p>
<h2 className="mt-1 text-2xl font-bold text-navy-900 dark:text-horchata-100">
  Speaking 🎤                     {/* heading + emoji */}
</h2>
```

- Subheader: short, uppercase, `text-horchata-700 dark:text-accent-light`, no emoji
- Main heading: title case, emoji at the end, `dark:text-horchata-100`
- Never use a heading without the subheader label above it

## Alternating Section Backgrounds 🎨

Pages must alternate between light and dark section backgrounds.

**Rules:**
- **Page headers** (PageHeader component or first hero section): always **light** bg
- **ConnectCTA** (last content section before nav footer): always **light** bg (`bg-horchata-50 dark:bg-navy-900`)
- **Nav footer**: always **dark** bg (`bg-horchata-100`) — this is the site-wide footer component
- All sections in between alternate, starting with dark after the header

**Light sections**: `bg-white` or `bg-horchata-50 dark:bg-navy-900`

**Dark sections**: `border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950`

Pattern: PageHeader(light) → dark → light → dark → NewsletterCTA → ConnectCTA(light) → Footer nav(dark)

When adding a new section, check what the section before it is and apply the opposite bg. Use `sectionClassName` prop on shared components (like `TestimonialsPreview`) to override their default bg when needed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
