#!/usr/bin/env node
/**
 * Keeps one open "📋 Page update suggestions" issue with the latest report
 * from scripts/suggest-page-updates.js. Run by
 * .github/workflows/suggest-updates.yml.
 *
 * Usage: GH_REPO=owner/name node scripts/suggestions-issue.js <report.md>
 * Needs the gh CLI, signed in with GH_TOKEN.
 */

const fs = require("fs");
const { execFileSync } = require("child_process");

const TITLE = "📋 Page update suggestions";
const LABELS = ["content", "automated"];
const BOT = "github-actions[bot]";

/** GitHub can change line endings and trailing space, which isn't a new report. */
function normalize(body) {
  return (body || "").replace(/\r\n/g, "\n").trim();
}

/**
 * What to do with a report, given the repo's issues (GitHub REST API shape):
 * update the open issue, create one, or nothing. Only issues the workflow
 * opened under the exact title count, so the old dated ones are ignored.
 */
function planAction(issues, report) {
  const ours = issues.filter((i) => !i.pull_request && i.title === TITLE && i.user?.login === BOT);
  const same = (issue) => normalize(issue.body) === normalize(report);

  const open = ours.filter((i) => i.state === "open").sort((a, b) => b.number - a.number)[0];
  if (open) {
    return same(open)
      ? { type: "none", reason: `#${open.number} already has this report` }
      : { type: "update", number: open.number };
  }

  if (!/^## /m.test(report)) return { type: "none", reason: "the report has no suggestions" };

  const closed = ours
    .filter((i) => i.state === "closed")
    .sort((a, b) => Date.parse(b.closed_at) - Date.parse(a.closed_at))[0];
  if (closed && same(closed)) {
    return { type: "none", reason: `#${closed.number} was closed with this same report` };
  }
  return { type: "create" };
}

function gh(args, input) {
  return execFileSync("gh", ["api", ...args], {
    encoding: "utf8",
    input: input && JSON.stringify(input),
    maxBuffer: 64 * 1024 * 1024,
  });
}

function main() {
  const report = normalize(fs.readFileSync(process.argv[2], "utf8"));
  const base = `repos/${process.env.GH_REPO}/issues`;

  // The REST list, not `gh issue list --label`: that one searches, and a
  // just-created issue can be missing from search for a while
  const query = `state=all&per_page=100&creator=${encodeURIComponent(BOT)}`;
  const issues = JSON.parse(gh(["--paginate", "--slurp", `${base}?${query}`])).flat();

  const action = planAction(issues, report);
  if (action.type === "none") {
    console.log(`Nothing to do: ${action.reason}.`);
  } else if (action.type === "update") {
    gh(["-X", "PATCH", `${base}/${action.number}`, "--input", "-"], { body: report });
    console.log(`Updated #${action.number}.`);
  } else {
    const issue = JSON.parse(
      gh(["-X", "POST", base, "--input", "-"], { title: TITLE, body: report, labels: LABELS }),
    );
    console.log(`Created #${issue.number}: ${issue.html_url}`);
  }
}

module.exports = { TITLE, planAction };

if (require.main === module) main();
