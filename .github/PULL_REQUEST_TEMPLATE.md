<!--
Write for a reviewer who will also read the diff. Don't list files or restate
the code: say what the diff can't show. Delete a section's comment once it's
filled in, and drop "Review focus" if there's nothing to flag.
Keep any lines above "## Why" (agent PRs start with an attribution line).
-->

## Why

<!-- The problem or goal in a sentence or two, and what prompted it (an issue, a bug report, a request). -->

## What changes for visitors

<!-- What someone on the site now sees or can do. For CI, tests, docs or refactors: "Nothing on the site" plus what changes for whoever works on the repo. -->

## Before and after

<!--
Required on every PR. Same page, same spot, same viewport in both columns.
Site changes: phone (390px wide) and desktop (1280px). Add dark mode when
colors, backgrounds or images change. Before = production, after = this
PR's Vercel preview.
No visible change: show what did change instead (a check's output, the
rendered doc, a terminal run).
How to attach images: see "Screenshots in PRs" in AGENTS.md.
-->

| | Before | After |
|---|---|---|
| Phone | | |
| Desktop | | |

## Review focus

<!-- Only what a reviewer could miss: a judgment call or tradeoff, anything you're unsure of, new env vars or secrets, redirects or URL changes, edits to published posts, a visual baseline update, a follow-up PR. -->

## Verified

<!-- What you checked by hand that CI doesn't, and the result. CI already runs lint, typecheck, unit tests, docs:check, axe, Lighthouse, Playwright and visual regression (.github/workflows/pr.yml), so don't list those. -->

- [ ] Fits [what the site accepts](https://github.com/FrancesCoronel/francescoronel.com/blob/main/.github/CONTRIBUTING.md#what-i-wont-accept)
