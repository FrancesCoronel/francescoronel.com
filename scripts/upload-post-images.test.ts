import { describe, expect, it } from "vitest";
import { splitBlobPath } from "./upload-post-images.js";

describe("splitBlobPath", () => {
  it("keeps the image's folder and drops the extension", () => {
    expect(splitBlobPath("speaking/team-photo.jpg")).toEqual({ folder: "speaking", name: "team-photo" });
    expect(splitBlobPath("blog/2026/launch.png")).toEqual({ folder: "blog/2026", name: "launch" });
  });

  it("lowercases folders into names the upload route accepts", () => {
    expect(splitBlobPath("Speaking Events/GHC_2026/a.jpg")).toEqual({ folder: "speaking-events/ghc-2026", name: "a" });
  });

  it("caps the depth at three folders and sends top-level images to static/", () => {
    expect(splitBlobPath("a/b/c/d/e.webp").folder).toBe("a/b/c");
    expect(splitBlobPath("headshot.jpg")).toEqual({ folder: "static", name: "headshot" });
  });
});
