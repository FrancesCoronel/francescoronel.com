import { describe, expect, it } from "vitest";
import { blobAuth } from "./blob-auth";

describe("blobAuth", () => {
  it("uses the store ID (OIDC) whenever Vercel provides one, even with a token around", () => {
    expect(blobAuth({ IMAGES_BLOB_STORE_ID: "store_a", IMAGES_BLOB_READ_WRITE_TOKEN: "t" })).toEqual({
      storeId: "store_a",
    });
    expect(blobAuth({ IMAGES_STORE_ID: "store_b" })).toEqual({ storeId: "store_b" });
    expect(blobAuth({ BLOB_STORE_ID: "store_c", BLOB_READ_WRITE_TOKEN: "t" })).toEqual({ storeId: "store_c" });
  });

  it("falls back to the read-write token before the OIDC upgrade", () => {
    expect(blobAuth({ IMAGES_BLOB_READ_WRITE_TOKEN: "images", BLOB_READ_WRITE_TOKEN: "stale" })).toEqual({
      token: "images",
    });
    expect(blobAuth({ BLOB_READ_WRITE_TOKEN: "plain" })).toEqual({ token: "plain" });
  });

  it("returns null when nothing is configured", () => {
    expect(blobAuth({})).toBeNull();
    expect(blobAuth({ IMAGES_BLOB_STORE_ID: "", BLOB_READ_WRITE_TOKEN: "" })).toBeNull();
  });
});
