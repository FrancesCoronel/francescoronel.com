# Contributing

This is a personal website. External contributions are welcome for:

- **Bug reports** — broken links, rendering issues, accessibility problems
- **Typo or content fixes** — small corrections to existing posts or pages
- **Performance or a11y improvements** — measurable wins with Lighthouse or axe evidence

## What I won't accept

- New blog posts or content on my behalf
- Design overhauls or significant layout changes
- Dependency upgrades without a clear bug fix rationale

## How to contribute

1. [Get in touch](https://francescoronel.com/contact) first for anything beyond a one-line fix
2. Fork the repo and create a branch off `main`
3. Make your change, then run `npm run lint`, `npm run typecheck` and `npm run test:coverage` locally (and `npm run build` for routing, config or content changes)
4. Open a pull request and fill in the template: why, what visitors notice, and before and after screenshots (phone and desktop) pasted into the description. Skip anything the diff already shows

## Local setup

```bash
npm ci
npm run dev       # http://localhost:3000
npm run build     # full build + Pagefind index
npm run lint      # ESLint
npm run lint:md   # Markdown lint for posts
```

## Code style

- TypeScript everywhere (strict mode)
- Tailwind CSS 4 utility classes — no new CSS files
- Follow the existing component patterns in `components/`
- No new dependencies without discussing it first

## License

The source code (everything outside `content/` and `public/`) is licensed under the [MIT License](../LICENSE). By submitting a code contribution, you agree it may be distributed under that license.

Blog posts, images, and other written content are © Frances Coronel, all rights reserved — this repo does not accept new blog content from contributors (see above).
