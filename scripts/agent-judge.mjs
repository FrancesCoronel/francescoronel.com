#!/usr/bin/env node
/**
 * Check the prose in a pull request (its description and the site copy it adds) against a
 * private rubric with Claude, and leave one comment with what it finds. Never blocks a merge.
 *
 * The rubric is not in this repo: it comes from the AGENT_JUDGE_RUBRIC secret. Comments and
 * logs here are public, so findings under rules listed in AGENT_JUDGE_PRIVATE_RULES (default:
 * every rule) are only counted in the comment; their details go to a private Slack webhook.
 *
 * Runs standalone (no imports from the repo) so the workflow can run it from main's copy.
 *
 * Env: GITHUB_TOKEN, GITHUB_REPOSITORY, PR_NUMBER, AGENT_JUDGE_API_KEY, AGENT_JUDGE_RUBRIC,
 * optional AGENT_JUDGE_PRIVATE_RULES ("3,4" or "all") and AGENT_JUDGE_SLACK_WEBHOOK_URL
 * (a webhook only Frances can read, such as a DM to herself; never a shared channel).
 */

export const MARKER = "<!-- agent-judge -->";
export const MODEL = "claude-opus-5-6";
const MAX_PROSE_CHARS = 60000;

const PROSE_FILE = /^(content\/.*\.(mdx?|json)|(app|components)\/.*\.tsx)$/;
const SKIP_FILE = /\.(test|stories)\.|-snapshots\//;
const SKIP_LINE = /(cardImage|featuredImage|blob\.vercel-storage\.com)/;

/** Added lines from the files that hold site copy, each block headed by its file name. */
export function collectProse(files) {
  const blocks = [];
  for (const file of files) {
    if (!PROSE_FILE.test(file.filename) || SKIP_FILE.test(file.filename) || !file.patch) continue;
    const added = file.patch
      .split("\n")
      .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
      .map((line) => line.slice(1))
      .filter((line) => line.trim() && !SKIP_LINE.test(line));
    if (added.length) blocks.push(`--- ${file.filename}\n${added.join("\n")}`);
  }
  return blocks.join("\n\n").slice(0, MAX_PROSE_CHARS);
}

export function buildUserMessage(pr, prose) {
  return [
    `PR TITLE: ${pr.title}`,
    `PR DESCRIPTION:\n${pr.body || "(none)"}`,
    `ADDED SITE COPY:\n${prose || "(none)"}`,
  ].join("\n\n");
}

export const FINDINGS_SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          rule: { type: "integer" },
          quote: { type: "string" },
          reason: { type: "string" },
        },
        required: ["rule", "quote", "reason"],
        additionalProperties: false,
      },
    },
  },
  required: ["findings"],
  additionalProperties: false,
};

export function systemPrompt(rubric) {
  return `${rubric}

You review one pull request on a public website repo against the rules above. Judge only prose: the PR title and description and the added site copy, not code. Report a finding only when the text clearly breaks a numbered rule; when it doesn't, return no findings. For each finding give the rule number, the exact words from the PR that break it (under 200 characters), and one short sentence on what to change. That sentence must not restate, describe or name the rule.`;
}

/** "all", empty or unset means every rule is private. */
export function parsePrivateRules(value) {
  const text = (value || "").trim();
  if (!text || text === "all") return "all";
  return new Set(text.split(",").map((n) => Number(n.trim())).filter(Number.isInteger));
}

export function splitFindings(findings, privateRules) {
  const isPrivate = (f) => privateRules === "all" || privateRules.has(f.rule);
  return {
    publicFindings: findings.filter((f) => !isPrivate(f)),
    privateFindings: findings.filter(isPrivate),
  };
}

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

export function buildComment({ publicFindings, privateCount, slackSent, failed }) {
  const lines = [MARKER, "**Copy check** (comments only, never blocks a merge)", ""];
  if (failed) {
    lines.push("The check couldn't run this time. Nothing to do here.");
    return lines.join("\n");
  }
  if (!publicFindings.length && !privateCount) {
    lines.push("No issues found in the description or the added copy.");
    return lines.join("\n");
  }
  for (const f of publicFindings) lines.push(`- "${oneLine(f.quote)}": ${oneLine(f.reason)}`);
  if (privateCount) {
    // Same words whatever the rule, so a public comment says nothing about what was found.
    const noun = privateCount === 1 ? "other note was" : "other notes were";
    lines.push(
      slackSent
        ? `- ${privateCount} ${noun} sent privately.`
        : `- ${privateCount} ${privateCount === 1 ? "other note" : "other notes"} couldn't be sent privately. Run this check again once AGENT_JUDGE_SLACK_WEBHOOK_URL is set.`,
    );
  }
  return lines.join("\n");
}

export function buildSlackText(prUrl, findings) {
  const items = findings.map((f) => `• (${f.rule}) "${oneLine(f.quote)}": ${oneLine(f.reason)}`);
  return `🔎 Copy check found ${findings.length} private item(s) on ${prUrl}\n${items.join("\n")}`;
}

async function github(path, options = {}) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
    },
  });
  if (!res.ok) throw new Error(`GitHub ${options.method || "GET"} ${path}: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

async function listFiles(repo, number) {
  const files = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await github(`/repos/${repo}/pulls/${number}/files?per_page=100&page=${page}`);
    files.push(...batch);
    if (batch.length < 100) break;
  }
  return files;
}

async function upsertComment(repo, number, body) {
  const comments = await github(`/repos/${repo}/issues/${number}/comments?per_page=100`);
  const mine = comments.find((c) => c.body?.startsWith(MARKER));
  if (mine) {
    await github(`/repos/${repo}/issues/comments/${mine.id}`, {
      method: "PATCH",
      body: JSON.stringify({ body }),
    });
  } else {
    await github(`/repos/${repo}/issues/${number}/comments`, {
      method: "POST",
      body: JSON.stringify({ body }),
    });
  }
}

async function judge(rubric, userMessage) {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: process.env.AGENT_JUDGE_API_KEY });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: { type: "json_schema", schema: FINDINGS_SCHEMA } },
    system: systemPrompt(rubric),
    messages: [{ role: "user", content: userMessage }],
  });
  const { input_tokens, output_tokens } = response.usage;
  console.log(`Tokens: ${input_tokens} in, ${output_tokens} out (${response.stop_reason})`);
  if (response.stop_reason !== "end_turn") throw new Error(`Stopped: ${response.stop_reason}`);
  const text = response.content.find((b) => b.type === "text")?.text ?? "";
  return JSON.parse(text).findings;
}

async function main() {
  const { GITHUB_REPOSITORY: repo, PR_NUMBER: number } = process.env;
  const rubric = process.env.AGENT_JUDGE_RUBRIC;
  if (!rubric || !process.env.AGENT_JUDGE_API_KEY) {
    console.log("Copy check isn't set up (AGENT_JUDGE_RUBRIC or AGENT_JUDGE_API_KEY missing).");
    return;
  }

  const pr = await github(`/repos/${repo}/pulls/${number}`);
  const prose = collectProse(await listFiles(repo, number));
  if (!prose && !pr.body) {
    console.log("No prose to check.");
    return;
  }

  let findings;
  try {
    findings = await judge(rubric, buildUserMessage(pr, prose));
  } catch (error) {
    // Logs are public: say only that it failed, never what the model wrote.
    console.log(`Copy check failed: ${error.name}`);
    await upsertComment(repo, number, buildComment({ failed: true }));
    return;
  }

  const { publicFindings, privateFindings } = splitFindings(
    findings,
    parsePrivateRules(process.env.AGENT_JUDGE_PRIVATE_RULES),
  );
  let slackSent = false;
  if (privateFindings.length && process.env.AGENT_JUDGE_SLACK_WEBHOOK_URL) {
    const res = await fetch(process.env.AGENT_JUDGE_SLACK_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: buildSlackText(pr.html_url, privateFindings) }),
    });
    slackSent = res.ok;
  }
  await upsertComment(
    repo,
    number,
    buildComment({ publicFindings, privateCount: privateFindings.length, slackSent }),
  );
  console.log(`Findings: ${publicFindings.length} public, ${privateFindings.length} private.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.log(`Copy check error: ${error.message}`);
  });
}
