import { afterEach, describe, expect, it, vi } from "vitest";
import { getAllBlogPosts, getAllPosts } from "@/lib/content";
import { GET, generateStaticParams } from "./route";

const call = (slug: string) => GET(new Request(`https://francescoronel.com/posts/${slug}.md`), { params: Promise.resolve({ slug }) });

describe("/posts/<slug>.md", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("serves a post as Markdown with a canonical link header", async () => {
    const post = getAllBlogPosts()[0];
    const res = await call(post.slug);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("link")).toBe(`<https://francescoronel.com/posts/${post.slug}>; rel="canonical"`);
    const text = await res.text();
    expect(text.startsWith(`# ${post.title}\n`)).toBe(true);
    expect(text).toContain(`- Canonical URL: https://francescoronel.com/posts/${post.slug}`);
  });

  it("leaves no JSX components in any post outside code blocks", async () => {
    const leftovers: string[] = [];
    for (const post of getAllBlogPosts()) {
      const text = await (await call(post.slug)).text();
      const prose = text.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "").replace(/`[^`\n]*`/g, "");
      if (/<\/?[A-Z][\w.]*[\s/>]/.test(prose)) leftovers.push(post.slug);
    }
    expect(leftovers).toEqual([]);
  });

  it("serves a project post", async () => {
    const project = getAllPosts().find((p) => p.postType === "project")!;
    const res = await call(project.slug);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(`# ${project.title}`);
  });

  it("answers 404 for an unknown post", async () => {
    const res = await call("no-such-post");
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
  });

  it("pre-renders every post except on previews", () => {
    expect(generateStaticParams().length).toBeGreaterThan(500);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(generateStaticParams()).toEqual([]);
  });
});
