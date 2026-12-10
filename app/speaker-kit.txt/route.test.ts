import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("/speaker-kit.txt", () => {
  it("serves the speaker kit as plain text", async () => {
    const res = GET();
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    const text = await res.text();
    expect(text).toContain("# Frances Coronel: speaker kit");
    expect(text).toContain("https://francescoronel.com/images/speaking/frances-coronel-headshot.jpg");
    expect(text).toContain("https://francescoronel.com/speaking#invite-form");
  });
});
