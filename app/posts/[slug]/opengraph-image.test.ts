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

  it("renders a title card for an unknown slug and for /speaking", async () => {
    expect((await jpegSize(await Image(params("nope")))).size).toEqual([1200, 630]);
    expect((await jpegSize(await SpeakingImage())).size).toEqual([1200, 630]);
  }, 30_000);
});
