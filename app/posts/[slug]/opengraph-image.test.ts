import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import Image, { alt, contentType, generateStaticParams, size } from "./opengraph-image";
import SpeakingImage from "../../speaking/opengraph-image";
import * as content from "@/lib/content";
import { getPostSlugs } from "@/lib/content";

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function jpegSize(res: Response) {
  const buf = Buffer.from(await res.arrayBuffer());
  expect(res.headers.get("content-type")).toBe("image/jpeg");
  expect([buf[0], buf[1]]).toEqual([0xff, 0xd8]);
  const sof = [0xc0, 0xc2]
    .map((m) => buf.indexOf(Buffer.from([0xff, m])))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b)[0];
  return { size: [buf.readUInt16BE(sof + 7), buf.readUInt16BE(sof + 5)], bytes: buf.length };
}

const localPost = () => {
  const post = content.getPost("tidepool-day-2026")!;
  expect(post.featuredImage.startsWith("/images/")).toBe(true);
  return post;
};

describe("post share card", () => {
  it("declares a 1200x630 JPEG for every post", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/jpeg");
    expect(alt).toBeTruthy();
    expect(generateStaticParams()).toHaveLength(getPostSlugs().length);
  });

  it("shows a post's featured image when it has one", async () => {
    const post = localPost();
    vi.spyOn(content, "getPost").mockReturnValueOnce({ ...post, title: "Photo" });
    const photo = await jpegSize(await Image(params(post.slug)));
    vi.spyOn(content, "getPost").mockReturnValueOnce({ ...post, featuredImage: "" });
    const title = await jpegSize(await Image(params(post.slug)));
    expect(photo.size).toEqual([1200, 630]);
    expect(title.size).toEqual([1200, 630]);
    // a photo compresses far worse than the flat title card
    expect(photo.bytes).toBeGreaterThan(title.bytes * 1.5);
  }, 30_000);

  it("falls back to the title card when the image is missing or too small", async () => {
    const post = localPost();
    vi.spyOn(content, "getPost").mockReturnValueOnce({ ...post, featuredImage: "" });
    const title = await jpegSize(await Image(params(post.slug)));
    for (const featuredImage of ["/images/does-not-exist.jpg", "/images/organizations/stanford-university.png"]) {
      vi.spyOn(content, "getPost").mockReturnValueOnce({ ...post, featuredImage });
      expect(await jpegSize(await Image(params(post.slug)))).toEqual(title);
    }
  }, 30_000);

  it("fetches a remote featured image, and falls back when the fetch fails", async () => {
    const post = localPost();
    const file = await readFile(join(process.cwd(), "public", post.featuredImage));
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(new Uint8Array(file)))
      .mockResolvedValueOnce(new Response("gone", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      const remote = { ...post, featuredImage: "https://example.com/cover.jpeg" };
      vi.spyOn(content, "getPost").mockReturnValueOnce(remote);
      const photo = await jpegSize(await Image(params(post.slug)));
      vi.spyOn(content, "getPost").mockReturnValueOnce(remote);
      const fallback = await jpegSize(await Image(params(post.slug)));
      vi.spyOn(content, "getPost").mockReturnValueOnce({ ...post, featuredImage: "" });
      const title = await jpegSize(await Image(params(post.slug)));
      expect(fetchMock).toHaveBeenCalledWith("https://example.com/cover.jpeg", expect.anything());
      expect(photo.bytes).not.toBe(title.bytes);
      expect(fallback).toEqual(title);
    } finally {
      vi.unstubAllGlobals();
    }
  }, 30_000);

  it("renders a title card for an unknown slug and for /speaking", async () => {
    expect((await jpegSize(await Image(params("nope")))).size).toEqual([1200, 630]);
    expect((await jpegSize(await SpeakingImage())).size).toEqual([1200, 630]);
  }, 30_000);
});
