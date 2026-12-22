#!/usr/bin/env bash
# Vercel "Ignored Build Step" (vercel.json ignoreCommand). Exit 0 = skip, exit 1 = build.
# Production always builds. A preview builds only when something that can change
# what the site looks like or serves changed since the last deployed commit.
set -uo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "Production deploy: building."
  exit 1
fi

git fetch --quiet --depth=50 origin main 2>/dev/null || true

if [ -n "${VERCEL_GIT_PREVIOUS_SHA:-}" ] && git cat-file -e "${VERCEL_GIT_PREVIOUS_SHA}^{commit}" 2>/dev/null; then
  BASE="$VERCEL_GIT_PREVIOUS_SHA"
elif BASE="$(git merge-base HEAD origin/main 2>/dev/null)" && [ -n "$BASE" ]; then
  :
else
  # No previous deployment and main couldn't be fetched (Vercel's clone often
  # can't), so there's no base for the whole branch. Comparing against HEAD^
  # alone would skip a branch whose newest commit is docs-only even when
  # earlier commits change the site, so build instead.
  echo "No previous deployment or merge base with main: building preview."
  exit 1
fi

# If git can't work out the diff (shallow clone, missing base), build rather
# than risk skipping a preview that has real changes.
if ! CHANGED="$(git diff --name-only "$BASE" HEAD 2>/dev/null)"; then
  echo "Could not diff against $BASE: building preview."
  exit 1
fi
if [ -z "$CHANGED" ]; then
  echo "No file changes since $BASE: skipping preview."
  exit 0
fi

# Files that can't change the deployed site. Everything else builds, including
# app/, components/, lib/, content/ (posts and JSON), public/, types/, scripts/
# (postbuild runs scripts/build-search-index.mjs and next.config.ts imports
# scripts/dedup-redirects.json), next.config.ts, package.json and the lockfile.
# Only ROOT-level .md/.txt count as docs, so posts in content/ still get previews.
NON_UI_REGEX='^(\.github/|\.claude/|\.storybook/|\.vale/|\.vscode/|\.husky/|docs/|tests?/|__tests__/|e2e/)'
NON_UI_REGEX+='|^[^/]+\.(md|txt)$|(^|/)(README|CHANGELOG|LICENSE|CLAUDE|AGENTS|BACKLOG)(\.md)?$'
NON_UI_REGEX+='|^(\.editorconfig|\.gitignore|\.gitleaks\.toml|\.nvmrc|\.markdownlint\.json|\.pa11yci\.json|\.vale\.ini|\.env\.local\.example|lighthouserc\.json|lychee\.toml|eslint\.config\.mjs|vitest\.config\.ts|playwright(\.[a-z]+)?\.config\.ts|\.eslintrc.*|\.prettierrc.*)$'
NON_UI_REGEX+='|(\.test|\.spec|\.stories)\.(ts|tsx|js|mjs)$'

UI_FILES="$(echo "$CHANGED" | grep -Ev "$NON_UI_REGEX" || true)"
if [ -z "$UI_FILES" ]; then
  echo "Only non-UI files changed since $BASE: skipping preview."
  echo "$CHANGED"
  exit 0
fi

echo "UI-relevant changes found since $BASE: building preview."
echo "$UI_FILES" | head -20
exit 1
