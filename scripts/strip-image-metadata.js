/**
 * Remove location and other camera metadata from JPEG, PNG and WebP images
 * without re-encoding them.
 *
 * Phone photos carry EXIF, which often includes GPS coordinates of where the
 * photo was taken. Anything uploaded to Vercel Blob is public, so posts should
 * never ship that. JPEGs keep their EXIF orientation (rebuilt as a tiny EXIF
 * block with nothing else in it) so photos still display the right way up.
 *
 * Used by scripts/upload-post-images.js for new images and by
 * scripts/strip-blob-image-metadata.js for images already on Blob.
 */

const zlib = require("zlib");

const EXIF_HEADER = Buffer.from("Exif\0\0", "latin1");
const XMP_HEADER = "http://ns.adobe.com/xap/1.0/";
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_METADATA_CHUNKS = new Set(["eXIf", "tEXt", "iTXt", "zTXt"]);
const GPS_IFD_TAG = 0x8825;
const ORIENTATION_TAG = 0x0112;

function imageType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return "jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(PNG_SIGNATURE)) return "png";
  if (buf.length > 12 && buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

// --- TIFF (the format EXIF data uses) ---

function tiffReader(tiff) {
  const order = tiff.toString("latin1", 0, 2);
  if (order !== "II" && order !== "MM") return null;
  const le = order === "II";
  return {
    u16: (o) => (le ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o)),
    u32: (o) => (le ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o)),
  };
}

// Tags in the first IFD as { tag: entryOffset }
function ifd0Entries(tiff) {
  const r = tiffReader(tiff);
  if (!r || tiff.length < 8) return null;
  const ifd = r.u32(4);
  if (ifd + 2 > tiff.length) return null;
  const count = r.u16(ifd);
  const entries = {};
  for (let i = 0; i < count; i++) {
    const at = ifd + 2 + i * 12;
    if (at + 12 > tiff.length) break;
    entries[r.u16(at)] = at;
  }
  return { r, entries };
}

function tiffHasGps(tiff) {
  const parsed = ifd0Entries(tiff);
  if (!parsed) return false;
  const at = parsed.entries[GPS_IFD_TAG];
  if (at === undefined) return false;
  const gpsIfd = parsed.r.u32(at + 8);
  // A GPS IFD with zero entries carries no location
  return gpsIfd + 2 <= tiff.length && parsed.r.u16(gpsIfd) > 0;
}

function tiffOrientation(tiff) {
  const parsed = ifd0Entries(tiff);
  if (!parsed) return 1;
  const at = parsed.entries[ORIENTATION_TAG];
  if (at === undefined) return 1;
  const value = parsed.r.u16(at + 8);
  return value >= 1 && value <= 8 ? value : 1;
}

// An APP1 segment holding only the Orientation tag
function orientationOnlyApp1(orientation) {
  const tiff = Buffer.alloc(26);
  tiff.write("MM", 0, "latin1");
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4); // IFD0 right after the header
  tiff.writeUInt16BE(1, 8); // one entry
  tiff.writeUInt16BE(ORIENTATION_TAG, 10);
  tiff.writeUInt16BE(3, 12); // SHORT
  tiff.writeUInt32BE(1, 14); // count
  tiff.writeUInt16BE(orientation, 18);
  tiff.writeUInt32BE(0, 22); // no next IFD
  const payload = Buffer.concat([EXIF_HEADER, tiff]);
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([header, payload]);
}

// --- JPEG ---

// Segments before the image data, as { marker, start, end, data }
function jpegSegments(buf) {
  const segments = [];
  let at = 2;
  while (at + 4 <= buf.length && buf[at] === 0xff) {
    const marker = buf[at + 1];
    if (marker === 0xda) break; // start of scan: image data follows
    if (marker === 0xff) {
      at += 1; // fill byte
      continue;
    }
    const length = buf.readUInt16BE(at + 2);
    const end = at + 2 + length;
    if (length < 2 || end > buf.length) break;
    segments.push({ marker, start: at, end, data: buf.subarray(at + 4, end) });
    at = end;
  }
  return { segments, rest: at };
}

function isExif(seg) {
  return seg.marker === 0xe1 && seg.data.subarray(0, 6).equals(EXIF_HEADER);
}

function isXmp(seg) {
  return seg.marker === 0xe1 && seg.data.toString("latin1", 0, XMP_HEADER.length) === XMP_HEADER;
}

function jpegHasGps(buf) {
  return jpegSegments(buf).segments.some(
    (seg) =>
      (isExif(seg) && tiffHasGps(seg.data.subarray(6))) ||
      (isXmp(seg) && seg.data.toString("latin1").includes("GPSLatitude"))
  );
}

function stripJpeg(buf) {
  const { segments, rest } = jpegSegments(buf);
  let orientation = 1;
  const kept = [buf.subarray(0, 2)];
  let removed = 0;
  for (const seg of segments) {
    // APP1 holds EXIF and XMP; APP13 holds IPTC/Photoshop data. Both can carry
    // location, names and device details. APP0 (JFIF) and APP2 (color profile)
    // stay so colors render the same.
    if (seg.marker === 0xe1 || seg.marker === 0xed) {
      if (isExif(seg)) orientation = tiffOrientation(seg.data.subarray(6));
      removed++;
      continue;
    }
    kept.push(buf.subarray(seg.start, seg.end));
  }
  if (removed === 0) return { buffer: buf, changed: false };
  if (orientation !== 1) kept.splice(1, 0, orientationOnlyApp1(orientation));
  kept.push(buf.subarray(rest));
  return { buffer: Buffer.concat(kept), changed: true };
}

// --- PNG ---

function pngChunks(buf) {
  const chunks = [];
  let at = 8;
  while (at + 12 <= buf.length) {
    const length = buf.readUInt32BE(at);
    const type = buf.toString("latin1", at + 4, at + 8);
    const end = at + 12 + length;
    if (end > buf.length) break;
    chunks.push({ type, start: at, end, data: buf.subarray(at + 8, at + 8 + length) });
    at = end;
    if (type === "IEND") break;
  }
  return chunks;
}

// Text of a tEXt, zTXt or iTXt chunk, inflating it when compressed (XMP is
// often stored in a compressed iTXt chunk)
function pngText(chunk) {
  const { data, type } = chunk;
  const keywordEnd = data.indexOf(0);
  if (keywordEnd === -1) return data.toString("latin1");
  try {
    if (type === "zTXt") return zlib.inflateSync(data.subarray(keywordEnd + 2)).toString("latin1");
    if (type === "iTXt" && data[keywordEnd + 1] === 1) {
      // keyword\0 flag method language\0 translated\0 text
      const lang = data.indexOf(0, keywordEnd + 3);
      const translated = data.indexOf(0, lang + 1);
      return zlib.inflateSync(data.subarray(translated + 1)).toString("latin1");
    }
  } catch {
    return data.toString("latin1");
  }
  return data.toString("latin1");
}

function pngHasGps(buf) {
  return pngChunks(buf).some(
    (c) =>
      (c.type === "eXIf" && tiffHasGps(c.data)) ||
      (c.type !== "eXIf" && PNG_METADATA_CHUNKS.has(c.type) && pngText(c).includes("GPSLatitude"))
  );
}

function stripPng(buf) {
  const chunks = pngChunks(buf);
  const kept = chunks.filter((c) => !PNG_METADATA_CHUNKS.has(c.type));
  if (kept.length === chunks.length) return { buffer: buf, changed: false };
  return {
    buffer: Buffer.concat([PNG_SIGNATURE, ...kept.map((c) => buf.subarray(c.start, c.end))]),
    changed: true,
  };
}

// --- WebP ---

function webpChunks(buf) {
  const chunks = [];
  let at = 12;
  while (at + 8 <= buf.length) {
    const type = buf.toString("latin1", at, at + 4);
    const length = buf.readUInt32LE(at + 4);
    const end = at + 8 + length + (length % 2); // chunks pad to even sizes
    if (at + 8 + length > buf.length) break;
    chunks.push({ type, start: at, end: Math.min(end, buf.length), data: buf.subarray(at + 8, at + 8 + length) });
    at = end;
  }
  return chunks;
}

function webpHasGps(buf) {
  return webpChunks(buf).some(
    (c) =>
      (c.type === "EXIF" && tiffHasGps(c.data.subarray(0, 6).equals(EXIF_HEADER) ? c.data.subarray(6) : c.data)) ||
      (c.type === "XMP " && c.data.toString("latin1").includes("GPSLatitude"))
  );
}

function stripWebp(buf) {
  const chunks = webpChunks(buf);
  const kept = chunks.filter((c) => c.type !== "EXIF" && c.type !== "XMP ");
  if (kept.length === chunks.length) return { buffer: buf, changed: false };
  const parts = kept.map((c) => Buffer.from(buf.subarray(c.start, c.end)));
  const vp8x = kept.findIndex((c) => c.type === "VP8X");
  if (vp8x !== -1) parts[vp8x][8] &= ~(0x08 | 0x04); // clear the EXIF and XMP flags
  const body = Buffer.concat(parts);
  const header = Buffer.alloc(12);
  header.write("RIFF", 0, "latin1");
  header.writeUInt32LE(body.length + 4, 4);
  header.write("WEBP", 8, "latin1");
  return { buffer: Buffer.concat([header, body]), changed: true };
}

/** True when the image's EXIF or XMP data includes GPS coordinates. */
function hasGps(buf) {
  switch (imageType(buf)) {
    case "jpeg":
      return jpegHasGps(buf);
    case "png":
      return pngHasGps(buf);
    case "webp":
      return webpHasGps(buf);
    default:
      return false;
  }
}

/**
 * Returns { buffer, changed, supported }. Unsupported formats (GIF, SVG, AVIF,
 * HEIC) come back unchanged with supported: false.
 */
function stripImageMetadata(buf) {
  switch (imageType(buf)) {
    case "jpeg":
      return { ...stripJpeg(buf), supported: true };
    case "png":
      return { ...stripPng(buf), supported: true };
    case "webp":
      return { ...stripWebp(buf), supported: true };
    default:
      return { buffer: buf, changed: false, supported: false };
  }
}

module.exports = { hasGps, stripImageMetadata };
