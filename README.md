# francescoronel.com 🌐

My personal website, fully self-owned and prompt-driven: a Next.js site with MDX posts, JSON data and static search, hosted on Vercel.

**Live:** [francescoronel.com](https://francescoronel.com) · **Project board:** [GitHub Projects](https://github.com/users/FrancesCoronel/projects/3/)

[![Screenshot of the francescoronel.com homepage](.github/img/screenshot.png)](https://francescoronel.com)

---

## Tech Stack 🛠️

| Layer | What it uses |
|---|---|
| Framework | Next.js App Router with React |
| Styling | Tailwind CSS, with design tokens in [`design-tokens/tokens.json`](./design-tokens/tokens.json) |
| Content | MDX posts in [`content/posts/`](./content/posts/) and JSON data in [`content/`](./content/) |
| Search | Pagefind, built from the rendered pages after each build |
| Images | Vercel Blob |
| Forms and email | Resend for the newsletter (double opt-in) and the speaking invite form; Formspree for the contact form |
| Analytics and errors | Vercel Analytics, Speed Insights and Sentry |
| Tests | Vitest, Storybook, Playwright, axe and Lighthouse |

Versions live in [`package.json`](./package.json), so this README never lists them.

## Getting Started 🚀

```bash
npm ci                              # install (npm only; package-lock.json is the lockfile)
cp .env.local.example .env.local    # every variable is commented; fill in only what you need
npm run dev                         # http://localhost:3000
```

[`.env.local.example`](./.env.local.example) is the list of environment variables. Pages build without the keys; features that need one (newsletter, mentoring feed, uploads) turn off or fail politely.

## Everyday Commands 💻

```bash
npm run dev            # dev server
npm run build          # production build, then the Pagefind index
npm run lint           # ESLint
npm run typecheck      # tsc
npm run test:coverage  # unit tests with coverage
npm run test:e2e       # Playwright (run npm run build first)
npm run docs:check     # checks the docs still match the repo
```

Every other script (Storybook, Lighthouse, link previews, design tokens, focused e2e runs) is in the `scripts` block of [`package.json`](./package.json).

## Where Things Live 🗂️

| Path | What's there |
|---|---|
| [`app/`](./app/) | Pages, route handlers and metadata routes |
| [`components/`](./components/) | Layout, page sections, shared UI and MDX overrides |
| [`lib/`](./lib/) | Content loading, metadata and helpers (no React) |
| [`content/`](./content/) | Blog posts and structured data |
| [`e2e/`](./e2e/) | Playwright specs |
| [`scripts/`](./scripts/) | Scripts that CI or a package script runs, plus maintenance tools |
| [`.github/workflows/`](./.github/workflows/) | CI, cross-posting, newsletter and link checks |

[`AGENTS.md`](./AGENTS.md) has the full architecture, conventions and publishing workflow. It's written for AI coding agents and humans alike.

## Tests and CI ✅

Every pull request runs [`.github/workflows/pr.yml`](./.github/workflows/pr.yml): lint, typecheck, unit tests with a coverage floor, a security audit, axe and Lighthouse gates on key pages, and Playwright end to end tests. That file is the source of truth for which checks run and their thresholds. Docs-only PRs skip the build-heavy checks.

## Deploying 🚢

Vercel builds a preview for every pull request and deploys `main` to production. New posts on `main` also trigger cross-posting and a draft newsletter (see [`.github/workflows/`](./.github/workflows/)).

## Keeping This README Current 🌱

This README describes how the repo works, not how big it is. It skips versions, counts and feature lists that would go stale, and links to the file that owns each fact instead. `npm run docs:check` (run in CI) fails when a doc mentions a script that doesn't exist, links to a missing file, or adds a hardcoded version or count here.

## Contributing 🤝🏽

Bug reports, typo fixes and measurable performance or accessibility improvements are welcome. See [`.github/CONTRIBUTING.md`](./.github/CONTRIBUTING.md).

## Security 🔒

See [`.github/SECURITY.md`](./.github/SECURITY.md) for how to report a vulnerability.

## License 📄

Source code is licensed under the [MIT License](./LICENSE). Blog posts, images and other written content in `content/` and `public/` are © Frances Coronel, all rights reserved, unless a post states otherwise.
