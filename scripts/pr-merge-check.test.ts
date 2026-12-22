import { describe, expect, it } from "vitest";
import { mergeProblems } from "./pr-merge-check.js";

const required = ["ci / ci", "coverage / coverage"];
const green = required.map((name) => ({ name, status: "completed", conclusion: "success" }));
const pr = { state: "open", merged: false, draft: false, base: "main" };

describe("pr-merge-check", () => {
  it("passes an up-to-date PR whose required checks all passed", () => {
    expect(mergeProblems({ pr, behindBy: 0, required, checks: green })).toEqual([]);
  });

  it("blocks a PR that is behind main even when its checks were green (the #469 bug)", () => {
    const problems = mergeProblems({ pr, behindBy: 3, required, checks: green });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/3 commits behind main/);
  });

  it("blocks failed, running and missing required checks", () => {
    const checks = [
      { name: "ci / ci", status: "completed", conclusion: "failure" },
      { name: "coverage / coverage", status: "in_progress", conclusion: null },
    ];
    const problems = mergeProblems({ pr, behindBy: 0, required: [...required, "e2e"], checks });
    expect(problems).toEqual([
      'required check "ci / ci" ended failure',
      'required check "coverage / coverage" is still in_progress',
      'required check "e2e" has not run on the latest commit',
    ]);
  });

  it("counts skipped checks as passing, like GitHub does", () => {
    const checks = [green[0], { name: "coverage / coverage", status: "completed", conclusion: "skipped" }];
    expect(mergeProblems({ pr, behindBy: 0, required, checks })).toEqual([]);
  });

  it("uses the newest run when a check was re-run", () => {
    const checks = [green[0], green[1], { name: "ci / ci", status: "completed", conclusion: "failure" }];
    expect(mergeProblems({ pr, behindBy: 0, required, checks })).toEqual([]);
  });

  it("blocks closed and draft PRs and reports merged ones", () => {
    expect(mergeProblems({ pr: { ...pr, state: "closed" }, behindBy: 0, required, checks: green })).toEqual(["PR is closed"]);
    expect(mergeProblems({ pr: { ...pr, draft: true }, behindBy: 0, required, checks: green })[0]).toMatch(/draft/);
    expect(mergeProblems({ pr: { ...pr, merged: true }, behindBy: 0, required, checks: green })).toEqual(["already merged"]);
  });
});
