import { createHash, timingSafeEqual } from "node:crypto";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { blobAuth } from "@/lib/blob-auth";

// Lets a Claude session (or any script) host an image without holding the Blob
// token: POST the image bytes with the x-upload-token header and get back a
// public Blob URL. By default it lands in social/ (for Buffer posts); pass
// ?folder=speaking (or blog/2026, ...) to put a post image in that folder, which
// is how the upload-post-images workflow publishes images from public/images/.
//
//   curl -X POST "https://francescoronel.com/api/social-upload?name=my-graphic" \
//     -H "x-upload-token: $SOCIAL_UPLOAD_TOKEN" --data-binary @my-graphic.png

// Vercel rejects request bodies over 4.5 MB before they reach the function
const MAX_BYTES = 4 * 1024 * 1024;

type ImageType = { ext: string; contentType: string };

// The type comes from the file's own bytes, not from a header the caller picks,
// so the endpoint can only ever store real images
function detectImageType(bytes: Uint8Array): ImageType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { ext: "png", contentType: "image/png" };
  }
  if (startsWith([0xff, 0xd8, 0xff])) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  // "GIF8"
  if (startsWith([0x47, 0x49, 0x46, 0x38])) {
    return { ext: "gif", contentType: "image/gif" };
  }
  // "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: "webp", contentType: "image/webp" };
  }
  return null;
}

// Hashing both sides gives timingSafeEqual the equal lengths it needs and
// keeps the comparison from leaking the token's length
function tokenMatches(given: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

// "My Graphic (final).PNG" -> "my-graphic-final"
function slugify(name: string): string {
  return name
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// "speaking", "blog/2026": lowercase folder names, up to three levels, no dots,
// so a folder can never climb out of the store's tree
const FOLDER = /^[a-z0-9-]+(?:\/[a-z0-9-]+){0,2}$/;

export async function POST(request: Request) {
  const expected = process.env.SOCIAL_UPLOAD_TOKEN;
  // OIDC (store ID) once the store connection is upgraded, the read-write token
  // until then; see lib/blob-auth.ts
  const auth = blobAuth();
  if (!expected || !auth) {
    return NextResponse.json({ error: "Social upload not configured" }, { status: 503 });
  }

  const given = request.headers.get("x-upload-token");
  if (!given || !tokenMatches(given, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tooLarge = NextResponse.json({ error: "Image must be 4 MB or smaller" }, { status: 413 });
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return tooLarge;

  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength > MAX_BYTES) return tooLarge;

  const type = detectImageType(bytes);
  if (!type) {
    return NextResponse.json(
      { error: "Body must be a PNG, JPEG, GIF or WebP image" },
      { status: 415 }
    );
  }

  const params = new URL(request.url).searchParams;
  const name = slugify(params.get("name") ?? "") || "graphic";
  const folder = params.get("folder");
  if (folder !== null && !FOLDER.test(folder)) {
    return NextResponse.json({ error: "Invalid folder" }, { status: 400 });
  }
  const date = new Date().toISOString().slice(0, 10);
  const pathname = folder ? `${folder}/${name}.${type.ext}` : `social/${date}-${name}.${type.ext}`;

  try {
    // The random suffix means an upload can never overwrite an image an
    // already-scheduled post points at
    const blob = await put(pathname, Buffer.from(bytes), {
      access: "public",
      contentType: type.contentType,
      addRandomSuffix: true,
      ...auth,
    });
    return NextResponse.json({
      url: blob.url,
      pathname: blob.pathname,
      contentType: type.contentType,
      size: bytes.byteLength,
    });
  } catch (err) {
    console.error("Social upload failed:", err);
    return NextResponse.json({ error: "Upload to Blob storage failed" }, { status: 502 });
  }
}
