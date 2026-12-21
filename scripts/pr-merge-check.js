#!/usr/bin/env node
/**
 * Says whether a pull request is safe to merge: its branch has every commit on
 * the base branch, and every status check the base branch's rules require
 * passed on the PR's latest commit.
 *
 * Why: GitHub lets an admin merge past the ruleset on main. A PR whose checks
 * ran against an older main can then merge and turn main red, when a rule
 * added to main in the meantime fails on its files (PR #469 broke the
 * card-image post check that #474 had just added). Agents merge with admin
 * rights, so they run this first and merge only when it passes.
 *
 * Usage:
 *   node scripts/pr-merge-check.js <pr-number> [owner/repo]
 *   → exit 0 and "ready" when safe; exit 1 with the reasons when not
 *
 * Needs the `gh` CLI signed in. Repo defaults to GITHUB_REPOSITORY or
 * FrancesCoronel/francescoronel.com.
 */

const { execFileSync } = require("child_process");

const DEFAULT_REPO = "FrancesCoronel/francescoronel.com";
// GitHub counts a skipped or neutral required check as passing
const PASSING = new Set(["success", "skipped", "neutral"]);

/**
 * Turn what GitHub says about a PR into a list of reasons it can't merge yet.
 * An empty list means it is ready.
 *
 * @param {object} input
 * @param {{ state: string, merged?: boolean, draft?: boolean, base: string }} input.pr
 * @param {number} input.behindBy commits on the base branch the PR's branch lacks
 * @param {string[]} input.required check names the base branch's rules require
 * @param {{ name: string, status: string, conclusion: string | null }[]} input.checks
 *   check runs and commit statuses on the PR's head commit
 */
function mergeProblems({ pr, behindBy, required, checks }) {
  const problems = [];
  if (pr.merged) return ["already merged"];
  if (pr.state !== "open") problems.push(`PR is ${pr.state}`);
  if (pr.draft) problems.push("PR is a draft; mark it ready for review first");
  if (behindBy > 0) {
    problems.push(
      `branch is ${behindBy} commit${behindBy === 1 ? "" : "s"} behind ${pr.base}: ` +
        "merge it in (PUT pulls/<n>/update-branch), wait for the checks, then run this again",
    );
  }
  for (const name of required) {
    // The newest run of a check wins: a re-run replaces an earlier failure
    const run = checks.find((c) => c.name === name);
    if (!run) problems.push(`required check "${name}" has not run on the latest commit`);
    else if (run.status !== "completed") problems.push(`required check "${name}" is still ${run.status}`);
    else if (!PASSING.has(run.conclusion)) problems.push(`required check "${name}" ended ${run.conclusion}`);
  }
  return problems;
}

function gh(path) {
  return JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
}

function loadPr(repo, number) {
  const raw = gh(`repos/${repo}/pulls/${number}`);
  const pr = { state: raw.state, merged: raw.merged, draft: raw.draft, base: raw.base.ref };
  const head = raw.head.sha;
  const compare = gh(`repos/${repo}/compare/${encodeURIComponent(raw.base.ref)}...${head}`);
  const rules = gh(`repos/${repo}/rules/branches/${encodeURIComponent(raw.base.ref)}`);
  const required = [
    ...new Set(
      rules
        .filter((r) => r.type === "required_status_checks")
        .flatMap((r) => r.parameters.required_status_checks.map((c) => c.context)),
    ),
  ];
  const checks = [];
  for (let page = 1; ; page++) {
    const { check_runs: runs } = gh(`repos/${repo}/commits/${head}/check-runs?per_page=100&page=${page}`);
    // Newest first, so find() in mergeProblems sees the latest run of each check
    runs.sort((a, b) => String(b.started_at).localeCompare(String(a.started_at)));
    checks.push(...runs.map((r) => ({ name: r.name, status: r.status, conclusion: r.conclusion })));
    if (runs.length < 100) break;
  }
  const { statuses } = gh(`repos/${repo}/commits/${head}/status`);
  for (const s of statuses) {
    checks.push({
      name: s.context,
      status: s.state === "pending" ? "in_progress" : "completed",
      conclusion: s.state === "error" ? "failure" : s.state,
    });
  }
  return { pr, behindBy: compare.behind_by, required, checks };
}

module.exports = { mergeProblems };

if (require.main === module) {
  const number = process.argv[2];
  const repo = process.argv[3] || process.env.GITHUB_REPOSITORY || DEFAULT_REPO;
  if (!/^\d+$/.test(number || "")) {
    console.error("Usage: node scripts/pr-merge-check.js <pr-number> [owner/repo]");
    process.exit(2);
  }
  const problems = mergeProblems(loadPr(repo, number));
  if (problems.length === 0) {
    console.log(`PR #${number} is ready to merge`);
  } else {
    console.error(`PR #${number} is not ready to merge:\n- ${problems.join("\n- ")}`);
    process.exit(1);
  }
}
