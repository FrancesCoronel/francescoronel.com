import { describe, expect, it } from "vitest";
import { alreadyShared } from "./bluesky-backlog.js";

describe("bluesky-backlog", () => {
  const links = "Read it https://francescoronel.com/posts/community-mate\nhttps://www.francescoronel.com/posts/lara-app";

  it("spots a post Frances already shared, with or without www", () => {
    expect(alreadyShared("community-mate", links)).toBe(true);
    expect(alreadyShared("lara-app", links)).toBe(true);
  });

  it("doesn't mistake a longer slug for a shared one", () => {
    expect(alreadyShared("community", links)).toBe(false);
    expect(alreadyShared("lara", links)).toBe(false);
  });
});
