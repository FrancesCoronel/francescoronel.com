import { describe, expect, it } from "vitest";
import Image, { alt, contentType, generateStaticParams, size } from "./opengraph-image";
import TwitterImage, { size as twitterSize } from "./twitter-image";
import SpeakingImage from "../../speaking/opengraph-image";
import { getPostSlugs } from "@/lib/content";

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function pngSize(res: Response) {
  const buf = Buffer.from(await res.arrayBuffer());
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe("post share card", () => {
  it("declares a 1200x630 PNG for every post", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(twitterSize).toEqual(size);
    expect(contentType).toBe("image/png");
    expect(alt).toBeTruthy();
    expect(generateStaticParams()).toHaveLength(getPostSlugs().length);
  });

  it("renders a 1200x630 PNG for a post, an emoji title and an unknown slug", async () => {
    for (const slug of ["reflecting-on-2025-looking-ahead-to-2026", "tidepool-day-2026", "nope"]) {
      expect(await pngSize(await Image(params(slug)))).toEqual([1200, 630]);
    }
    expect(await pngSize(await TwitterImage(params("tidepool-day-2026")))).toEqual([1200, 630]);
  }, 30_000);

  it("renders the /speaking card at 1200x630", async () => {
    expect(await pngSize(await SpeakingImage())).toEqual([1200, 630]);
  }, 30_000);
});
