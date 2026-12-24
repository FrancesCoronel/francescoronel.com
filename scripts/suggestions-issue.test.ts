import { describe, expect, it } from "vitest";
import { TITLE, planAction } from "./suggestions-issue.js";

const REPORT = "# Page Update Suggestions\n\n## Mentoring Page\n\n- **React**";
const OLD = REPORT.replace("React", "DevXP");

const issue = (number: number, fields = {}) => ({
  number,
  title: TITLE,
  state: "open",
  body: REPORT,
  closed_at: null,
  user: { login: "github-actions[bot]" },
  ...fields,
});
const closed = (number: number, closed_at: string, body: string) =>
  issue(number, { state: "closed", closed_at, body });

describe("planAction", () => {
  it("creates an issue when there is none", () => {
    expect(planAction([], REPORT)).toEqual({ type: "create" });
  });

  it("updates the open issue when the report changed", () => {
    expect(planAction([issue(7, { body: OLD })], REPORT)).toEqual({ type: "update", number: 7 });
  });

  it("leaves the open issue alone when only line endings differ", () => {
    const body = `${REPORT.replace(/\n/g, "\r\n")}\r\n`;
    expect(planAction([issue(7, { body })], REPORT).type).toBe("none");
  });

  it("doesn't reopen a report that was just closed", () => {
    expect(planAction([closed(7, "2026-12-20T00:00:00Z", REPORT)], REPORT).type).toBe("none");
  });

  it("compares with the most recently closed issue, not the newest one", () => {
    const issues = [closed(9, "2026-12-20T00:00:00Z", REPORT), closed(7, "2026-12-21T00:00:00Z", OLD)];
    expect(planAction(issues, REPORT)).toEqual({ type: "create" });
  });

  it("ignores old dated issues, other people's issues and pull requests", () => {
    const issues = [
      issue(1, { title: `${TITLE} (2026-12-22)` }),
      issue(2, { user: { login: "someone" } }),
      issue(3, { pull_request: {} }),
    ];
    expect(planAction(issues, REPORT)).toEqual({ type: "create" });
  });

  it("never opens an issue for an empty report, but clears an open one", () => {
    const empty = "# Page Update Suggestions\n\nNo new posts found.";
    expect(planAction([], empty).type).toBe("none");
    expect(planAction([issue(7)], empty)).toEqual({ type: "update", number: 7 });
  });
});
