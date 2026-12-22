import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { KEY, buildPayload, urlFor } from "./indexnow.js";

describe("indexnow", () => {
  it("serves the key file search engines check", () => {
    const file = path.join(__dirname, "..", "public", `${KEY}.txt`);
    expect(fs.readFileSync(file, "utf8")).toBe(KEY);
  });

  it("turns post and talk files into their page URLs", () => {
    expect(urlFor("content/posts/my-post.mdx")).toBe("https://francescoronel.com/posts/my-post");
    expect(urlFor("content/talks/mcp-101.mdx")).toBe("https://francescoronel.com/talks/mcp-101");
    expect(urlFor("/about")).toBe("https://francescoronel.com/about");
    expect(urlFor("/")).toBe("https://francescoronel.com");
    expect(urlFor("content/testimonials.json")).toBeNull();
  });

  it("builds one payload with each URL once", () => {
    expect(buildPayload(["content/posts/a.mdx", "content/posts/a.mdx", "app/page.tsx", "/posts"])).toEqual({
      host: "francescoronel.com",
      key: KEY,
      keyLocation: `https://francescoronel.com/${KEY}.txt`,
      urlList: ["https://francescoronel.com/posts/a", "https://francescoronel.com/posts"],
    });
  });
});
