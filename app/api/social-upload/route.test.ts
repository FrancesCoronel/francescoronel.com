import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { put } from "@vercel/blob";
import { POST } from "./route";

vi.mock("@vercel/blob", () => ({ put: vi.fn() }));
const putMock = vi.mocked(put);

const TOKEN = "test-upload-token";
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0];
const GIF = [0x47, 0x49, 0x46, 0x38, 0x39, 0x61];
const WEBP = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
const ascii = (text: string) => Array.from(new TextEncoder().encode(text));
const MP4 = [0, 0, 0, 0x20, ...ascii("ftypisom"), 0, 0, 2, 0];
const MOV = [0, 0, 0, 0x14, ...ascii("ftypqt  "), 0, 0, 2, 0];
const WEBM = [0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81];

function uploadRequest(
  body: number[] | Uint8Array,
  {
    token = TOKEN,
    name,
    folder,
    headers = {},
  }: { token?: string | null; name?: string; folder?: string; headers?: Record<string, string> } = {}
) {
  const url = new URL("https://francescoronel.com/api/social-upload");
  if (name !== undefined) url.searchParams.set("name", name);
  if (folder !== undefined) url.searchParams.set("folder", folder);
  return new Request(url, {
    method: "POST",
    headers: { ...(token ? { "x-upload-token": token } : {}), ...headers },
    body: new Uint8Array(body),
  });
}

beforeEach(() => {
  vi.stubEnv("SOCIAL_UPLOAD_TOKEN", TOKEN);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "blob-token");
  vi.stubEnv("IMAGES_BLOB_READ_WRITE_TOKEN", "");
  for (const name of ["IMAGES_BLOB_STORE_ID", "IMAGES_STORE_ID", "BLOB_STORE_ID"]) vi.stubEnv(name, "");
  vi.useFakeTimers({ now: new Date("2026-11-10T12:00:00Z") });
  putMock.mockImplementation(
    async (pathname) =>
      ({ url: `https://store.public.blob.vercel-storage.com/${pathname}`, pathname }) as Awaited<ReturnType<typeof put>>
  );
});

afterEach(() => {
  vi.useRealTimers();
  putMock.mockReset();
});

describe("POST /api/social-upload", () => {
  it("returns 503 when either secret is missing", async () => {
    for (const missing of ["SOCIAL_UPLOAD_TOKEN", "BLOB_READ_WRITE_TOKEN"]) {
      vi.stubEnv("SOCIAL_UPLOAD_TOKEN", TOKEN);
      vi.stubEnv("BLOB_READ_WRITE_TOKEN", "blob-token");
      vi.stubEnv(missing, "");
      const res = await POST(uploadRequest(PNG));
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: "Social upload not configured" });
    }
    expect(putMock).not.toHaveBeenCalled();
  });

  it("rejects a missing or wrong token", async () => {
    for (const token of [null, "wrong", `${TOKEN}x`]) {
      const res = await POST(uploadRequest(PNG, { token }));
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: "Unauthorized" });
    }
    expect(putMock).not.toHaveBeenCalled();
  });

  it("rejects bodies over 4 MB, by header or by actual size", async () => {
    const declared = await POST(uploadRequest(PNG, { headers: { "content-length": String(5 * 1024 * 1024) } }));
    expect(declared.status).toBe(413);

    const big = new Uint8Array(4 * 1024 * 1024 + 1);
    big.set(PNG);
    const actual = await POST(uploadRequest(big));
    expect(actual.status).toBe(413);
    expect(await actual.json()).toEqual({ error: "File must be 4 MB or smaller" });
    expect(putMock).not.toHaveBeenCalled();
  });

  it("rejects anything that is not an image or video, whatever its content type says", async () => {
    const html = ascii("<html><script>alert(1)</script></html>");
    const truncatedFtyp = [0, 0, 0, 0x20, ...ascii("ftyp")];
    const m4a = [0, 0, 0, 0x20, ...ascii("ftypM4A "), 0, 0, 2, 0];
    for (const body of [html, [], [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45], truncatedFtyp, m4a]) {
      const res = await POST(uploadRequest(body, { headers: { "content-type": "video/mp4" } }));
      expect(res.status).toBe(415);
      expect(await res.json()).toEqual({
        error: "Body must be a PNG, JPEG, GIF or WebP image, or an MP4, MOV or WebM video",
      });
    }
    expect(putMock).not.toHaveBeenCalled();
  });

  it("uploads a PNG under social/ with a dated, slugged name and returns the Blob URL", async () => {
    const res = await POST(uploadRequest(PNG, { name: "My Graphic (final).PNG" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      url: "https://store.public.blob.vercel-storage.com/social/2026-11-10-my-graphic-final.png",
      pathname: "social/2026-11-10-my-graphic-final.png",
      contentType: "image/png",
      size: PNG.length,
    });
    expect(putMock).toHaveBeenCalledWith("social/2026-11-10-my-graphic-final.png", Buffer.from(PNG), {
      access: "public",
      contentType: "image/png",
      addRandomSuffix: true,
      token: "blob-token",
    });
  });

  it("prefers the connected store's token over the unprefixed one", async () => {
    vi.stubEnv("IMAGES_BLOB_READ_WRITE_TOKEN", "images-token");
    for (const fallback of ["stale-token", ""]) {
      vi.stubEnv("BLOB_READ_WRITE_TOKEN", fallback);
      const res = await POST(uploadRequest(PNG));
      expect(res.status).toBe(200);
      expect(putMock).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.anything(),
        expect.objectContaining({ token: "images-token" })
      );
    }
  });

  it("uses OIDC (the store ID) instead of any token once Vercel provides one", async () => {
    vi.stubEnv("IMAGES_BLOB_STORE_ID", "store_abc");
    vi.stubEnv("IMAGES_BLOB_READ_WRITE_TOKEN", "images-token");
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(200);
    const options = putMock.mock.lastCall?.[2];
    expect(options).toMatchObject({ storeId: "store_abc" });
    expect(options).not.toHaveProperty("token");
  });

  it("works with only the store ID after the read-write token is revoked", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    vi.stubEnv("IMAGES_BLOB_STORE_ID", "store_abc");
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(200);
  });

  it("puts post images in the folder asked for, without a date prefix", async () => {
    for (const folder of ["speaking", "blog/2026", "assets/photos/2026"]) {
      const res = await POST(uploadRequest(JPEG, { name: "team photo.jpeg", folder }));
      expect(res.status).toBe(200);
      expect((await res.json()).pathname).toBe(`${folder}/team-photo.jpg`);
    }
    expect(putMock).toHaveBeenLastCalledWith(
      "assets/photos/2026/team-photo.jpg",
      expect.anything(),
      expect.objectContaining({ addRandomSuffix: true })
    );
  });

  it("rejects folders that could escape or aren't plain names", async () => {
    for (const folder of ["", "../static", "/static", "Speaking", "a/b/c/d", "speaking/", "spe aking", "a/./b"]) {
      const res = await POST(uploadRequest(PNG, { folder }));
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ error: "Invalid folder" });
    }
    expect(putMock).not.toHaveBeenCalled();
  });

  it("takes the extension and content type from the bytes for every supported format", async () => {
    const cases: [number[], string, string][] = [
      [JPEG, "jpg", "image/jpeg"],
      [GIF, "gif", "image/gif"],
      [WEBP, "webp", "image/webp"],
      [MP4, "mp4", "video/mp4"],
      [MOV, "mov", "video/quicktime"],
      [WEBM, "webm", "video/webm"],
    ];
    for (const [body, ext, contentType] of cases) {
      const res = await POST(uploadRequest(body, { name: "launch.png" }));
      expect(await res.json()).toMatchObject({ pathname: `social/2026-11-10-launch.${ext}`, contentType });
    }
  });

  it("keeps the path inside social/ and falls back to a default name", async () => {
    const traversal = await POST(uploadRequest(PNG, { name: "../../static/headshot" }));
    expect((await traversal.json()).pathname).toBe("social/2026-11-10-static-headshot.png");

    for (const name of [undefined, "", "!!!"]) {
      const res = await POST(uploadRequest(PNG, { name }));
      expect((await res.json()).pathname).toBe("social/2026-11-10-graphic.png");
    }
  });

  it("names a video with no name a clip", async () => {
    const res = await POST(uploadRequest(MP4));
    expect(await res.json()).toMatchObject({ pathname: "social/2026-11-10-clip.mp4", contentType: "video/mp4" });
  });

  it("returns 502 when Blob storage fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    putMock.mockRejectedValueOnce(new Error("blob down"));
    const res = await POST(uploadRequest(PNG));
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "Upload to Blob storage failed" });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
