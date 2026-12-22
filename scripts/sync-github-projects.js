/**
 * Syncs non-fork GitHub repos for FrancesCoronel into content/projects.json.
 *
 * For each non-fork, non-archived repo not already tracked in projects.json:
 *   - Adds a new entry with reasonable defaults (category: open-source)
 *   - Private repos are added with `repo` instead of `github`, so the site
 *     never links to a GitHub page visitors can't open
 * For repos already tracked (by `github` or `repo`):
 *   - Refreshes `status` and `endDate` only: archived on GitHub → archived,
 *     unarchived again → active. Hand-written copy is never touched
 *
 * Status for new repos: archived on GitHub → archived, otherwise by last push
 * (active < 6 months, complete < 24 months, archived after that).
 *
 * Private repos are only visible with a token that can read them (a
 * fine-grained PAT with read-only Metadata on all repos). Without one the
 * script sees public repos only.
 *
 * Usage:
 *   GITHUB_TOKEN=ghp_... node scripts/sync-github-projects.js
 *   node scripts/sync-github-projects.js --dry-run
 */

const fs = require("fs");
const path = require("path");

const PROJECTS_PATH = path.join(__dirname, "../content/projects.json");
const GITHUB_USER = "FrancesCoronel";

// Repos to skip — GitHub meta repos, already-curated entries without a github field,
// and application/template/exercise repos that aren't real projects
const SKIP_REPOS = new Set([
  // GitHub meta / profile
  "FrancesCoronel",
  "francescoronel",
  "readme",
  "template-repo",
  "organization",
  // Already curated in projects.json under a different slug (no github field)
  "ammalia",
  // Not real projects — application docs, job trackers, etc.
  "applications",
  "JAMstack-hackathon-application",
  // Private on purpose; keep off the public site unless Frances says otherwise
  "quipu",
]);

const isDryRun = process.argv.includes("--dry-run");

async function fetchAllRepos() {
  const headers = { Accept: "application/vnd.github.v3+json" };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  } else {
    console.warn(
      "⚠️  No GITHUB_TOKEN set — rate limit is 60 req/hr for unauthenticated requests"
    );
  }

  // /user/repos includes private repos, but only works with a user token
  const base = process.env.GITHUB_TOKEN
    ? "https://api.github.com/user/repos?affiliation=owner&visibility=all"
    : `https://api.github.com/users/${GITHUB_USER}/repos?type=owner`;
  const repos = [];
  let page = 1;
  while (true) {
    let res = await fetch(
      `${base}&sort=created&direction=desc&per_page=100&page=${page}`,
      { headers }
    );
    if (res.status === 403 && process.env.GITHUB_TOKEN && page === 1) {
      // An Actions GITHUB_TOKEN can't call /user/repos; fall back to public repos
      console.warn("⚠️  Token can't list private repos; syncing public repos only");
      return fetchPublicRepos(headers);
    }
    if (!res.ok) {
      throw new Error(
        `GitHub API error ${res.status}: ${await res.text()}`
      );
    }
    const data = await res.json();
    if (data.length === 0) break;
    repos.push(...data);
    page++;
  }
  return repos;
}

async function fetchPublicRepos(headers) {
  const repos = [];
  for (let page = 1; ; page++) {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?type=owner&sort=created&direction=desc&per_page=100&page=${page}`,
      { headers }
    );
    if (!res.ok) throw new Error(`GitHub API error ${res.status}: ${await res.text()}`);
    const data = await res.json();
    if (data.length === 0) return repos;
    repos.push(...data);
  }
}

function inferStatus(repo) {
  if (repo.archived) return "archived";
  const pushedAt = new Date(repo.pushed_at);
  const monthsAgo = (Date.now() - pushedAt) / (1000 * 60 * 60 * 24 * 30);
  if (monthsAgo < 6) return "active";
  if (monthsAgo < 24) return "complete";
  return "archived";
}

function titleCase(name) {
  return name
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function repoToProject(repo) {
  const status = inferStatus(repo);
  const highlights = [];
  if (repo.stargazers_count > 0) {
    highlights.push(`${repo.stargazers_count}+ GitHub stars`);
  }
  if (!repo.private) highlights.push(`GitHub: github.com/${GITHUB_USER}/${repo.name}`);
  const fullName = `${GITHUB_USER}/${repo.name}`;

  return {
    title: titleCase(repo.name),
    slug: repo.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    tagline: repo.description || titleCase(repo.name),
    logo: "",
    // A private repo's homepage can be a private endpoint, so never publish it
    url: repo.private ? "" : repo.homepage || `https://github.com/${fullName}`,
    startDate: repo.created_at,
    endDate: status === "active" ? null : repo.pushed_at,
    category: "open-source",
    status,
    description:
      repo.description ||
      (repo.private ? `${titleCase(repo.name)}, a side project.` : `${titleCase(repo.name)}, an open-source project on GitHub.`),
    highlights,
    skills: repo.private ? [] : ["open-source"],
    ...(repo.private ? { repo: fullName } : { github: fullName }),
  };
}

async function main() {
  const repos = await fetchAllRepos();
  console.log(`Fetched ${repos.length} total repos for ${GITHUB_USER}`);

  const projects = JSON.parse(fs.readFileSync(PROJECTS_PATH, "utf8"));

  // Build lookup of already-tracked repos (public `github` or private `repo`)
  const repoKey = (p) => (p.github || p.repo || "").toLowerCase();
  const trackedGithub = new Set(projects.map(repoKey).filter(Boolean));

  // Refresh status on tracked entries from GitHub's archived flag
  const byName = new Map(repos.map((r) => [r.full_name.toLowerCase(), r]));
  let statusChanges = 0;
  for (const p of projects) {
    const repo = byName.get(repoKey(p));
    if (!repo || repo.fork) continue;
    if (repo.archived && p.status !== "archived") {
      console.log(`  ~ ${p.slug}: ${p.status} → archived`);
      p.status = "archived";
      p.endDate = p.endDate || repo.pushed_at;
      statusChanges++;
    } else if (!repo.archived && p.status === "archived" && inferStatus(repo) === "active") {
      console.log(`  ~ ${p.slug}: archived → active`);
      p.status = "active";
      p.endDate = null;
      statusChanges++;
    }
  }
  // Also build set of tracked slugs to avoid collisions
  const trackedSlugs = new Set(projects.map((p) => p.slug));

  const newRepos = repos.filter((r) => {
    if (r.fork) return false;
    // Archived repos that were never on the site (take-homes, old exercises) stay off it
    if (r.archived) return false;
    if (SKIP_REPOS.has(r.name)) return false;
    if (trackedGithub.has(`${GITHUB_USER}/${r.name}`.toLowerCase())) return false;
    return true;
  });

  console.log(
    `\nFound ${newRepos.length} new non-fork repos not yet in projects.json:`
  );

  const newProjects = [];
  for (const repo of newRepos) {
    const project = repoToProject(repo);

    // Handle slug collisions
    if (trackedSlugs.has(project.slug)) {
      project.slug = `${project.slug}-gh`;
    }
    trackedSlugs.add(project.slug);

    console.log(
      `  + ${repo.full_name} (${repo.stargazers_count}★, ${project.status}) → ${project.slug}`
    );
    newProjects.push(project);
  }

  if (isDryRun) {
    console.log("\n🔍 Dry run — no changes written.");
    return;
  }

  if (newProjects.length === 0 && statusChanges === 0) {
    console.log("\n✅ projects.json is already up to date.");
    return;
  }

  // Sort new projects by startDate desc, merge after existing
  newProjects.sort(
    (a, b) => new Date(b.startDate) - new Date(a.startDate)
  );

  const merged = [...projects, ...newProjects];
  fs.writeFileSync(PROJECTS_PATH, JSON.stringify(merged, null, 2) + "\n");
  console.log(
    `\n✅ projects.json updated: ${merged.length} total projects (${newProjects.length} added, ${statusChanges} status changes)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
