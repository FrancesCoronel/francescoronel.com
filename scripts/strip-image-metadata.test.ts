import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { hasGps, stripImageMetadata } from "./strip-image-metadata.js";

// A big-endian TIFF block with Orientation and a GPS IFD holding one entry
function exifTiff({ orientation = 1, gps = true } = {}): Buffer {
  const entries = 1 + (gps ? 1 : 0);
  const ifd0Size = 2 + entries * 12 + 4;
  const gpsAt = 8 + ifd0Size;
  const tiff = Buffer.alloc(gpsAt + (gps ? 2 + 12 + 4 : 0));
  tiff.write("MM", 0, "latin1");
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4);
  tiff.writeUInt16BE(entries, 8);
  tiff.writeUInt16BE(0x0112, 10); // Orientation
  tiff.writeUInt16BE(3, 12);
  tiff.writeUInt32BE(1, 14);
  tiff.writeUInt16BE(orientation, 18);
  if (gps) {
    tiff.writeUInt16BE(0x8825, 22); // GPS IFD pointer
    tiff.writeUInt16BE(4, 24);
    tiff.writeUInt32BE(1, 26);
    tiff.writeUInt32BE(gpsAt, 30);
    tiff.writeUInt16BE(1, gpsAt); // one GPS entry
    tiff.writeUInt16BE(0x0001, gpsAt + 2); // GPSLatitudeRef
    tiff.writeUInt16BE(2, gpsAt + 4);
    tiff.writeUInt32BE(2, gpsAt + 6);
    tiff.write("N\0", gpsAt + 10, "latin1");
  }
  return tiff;
}

function segment(marker: number, payload: Buffer): Buffer {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([head, payload]);
}

const EXIF = Buffer.from("Exif\0\0", "latin1");
const JFIF = segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "latin1"));
const ICC = segment(0xe2, Buffer.from("ICC_PROFILE\0fake-profile", "latin1"));
const SCAN = Buffer.concat([Buffer.from([0xff, 0xda, 0, 4, 1, 2]), Buffer.from("image-bytes"), Buffer.from([0xff, 0xd9])]);

function jpeg(...segments: Buffer[]): Buffer {
  return Buffer.concat([Buffer.from([0xff, 0xd8]), ...segments, SCAN]);
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  return Buffer.concat([len, Buffer.from(type, "latin1"), data, Buffer.alloc(4)]); // CRC not checked here
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function webp(chunks: Buffer[]): Buffer {
  const body = Buffer.concat([Buffer.from("WEBP", "latin1"), ...chunks]);
  const head = Buffer.alloc(8);
  head.write("RIFF", 0, "latin1");
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

function riffChunk(type: string, data: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.write(type, 0, "latin1");
  head.writeUInt32LE(data.length, 4);
  return Buffer.concat([head, data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
}

describe("strip-image-metadata", () => {
  describe("JPEG", () => {
    it("finds GPS in EXIF and removes it", () => {
      const photo = jpeg(JFIF, segment(0xe1, Buffer.concat([EXIF, exifTiff()])), ICC);
      expect(hasGps(photo)).toBe(true);

      const { buffer, changed } = stripImageMetadata(photo);
      expect(changed).toBe(true);
      expect(hasGps(buffer)).toBe(false);
      expect(buffer.includes(Buffer.from("N\0", "latin1"))).toBe(false);
    });

    it("keeps the color profile, JFIF header and image data", () => {
      const photo = jpeg(JFIF, segment(0xe1, Buffer.concat([EXIF, exifTiff()])), ICC);
      const { buffer } = stripImageMetadata(photo);
      expect(buffer.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xd8]));
      expect(buffer.includes(JFIF)).toBe(true);
      expect(buffer.includes(ICC)).toBe(true);
      expect(buffer.subarray(buffer.length - SCAN.length)).toEqual(SCAN);
    });

    it("keeps a rotated photo's orientation and nothing else", () => {
      const photo = jpeg(JFIF, segment(0xe1, Buffer.concat([EXIF, exifTiff({ orientation: 6 })])));
      const { buffer } = stripImageMetadata(photo);
      expect(hasGps(buffer)).toBe(false);
      const app1 = buffer.indexOf(Buffer.from([0xff, 0xe1]));
      expect(app1).toBeGreaterThan(0);
      const tiff = buffer.subarray(app1 + 10);
      expect(tiff.readUInt16BE(8)).toBe(1); // one IFD entry
      expect(tiff.readUInt16BE(10)).toBe(0x0112);
      expect(tiff.readUInt16BE(18)).toBe(6);
    });

    it("drops orientation when it's already upright", () => {
      const photo = jpeg(segment(0xe1, Buffer.concat([EXIF, exifTiff({ orientation: 1 })])));
      const { buffer } = stripImageMetadata(photo);
      expect(buffer.indexOf(Buffer.from([0xff, 0xe1]))).toBe(-1);
    });

    it("finds GPS in XMP and removes XMP and IPTC", () => {
      const xmp = segment(0xe1, Buffer.from("http://ns.adobe.com/xap/1.0/\0<exif:GPSLatitude>37,58N</exif:GPSLatitude>", "latin1"));
      const iptc = segment(0xed, Buffer.from("Photoshop 3.0\0caption", "latin1"));
      const photo = jpeg(JFIF, xmp, iptc);
      expect(hasGps(photo)).toBe(true);
      const { buffer, changed } = stripImageMetadata(photo);
      expect(changed).toBe(true);
      expect(hasGps(buffer)).toBe(false);
      expect(buffer.includes(Buffer.from("Photoshop", "latin1"))).toBe(false);
    });

    it("ignores EXIF with an empty GPS block", () => {
      const tiff = exifTiff();
      tiff.writeUInt16BE(0, tiff.length - 18); // zero GPS entries
      expect(hasGps(jpeg(segment(0xe1, Buffer.concat([EXIF, tiff]))))).toBe(false);
    });

    it("leaves a clean JPEG untouched", () => {
      const photo = jpeg(JFIF, ICC);
      const result = stripImageMetadata(photo);
      expect(result.changed).toBe(false);
      expect(result.buffer).toBe(photo);
    });
  });

  describe("PNG", () => {
    it("removes eXIf and text chunks with GPS", () => {
      const png = Buffer.concat([
        PNG_SIG,
        pngChunk("IHDR", Buffer.alloc(13)),
        pngChunk("eXIf", exifTiff()),
        pngChunk("iTXt", Buffer.from("XML:com.adobe.xmp\0GPSLatitude", "latin1")),
        pngChunk("IDAT", Buffer.from("pixels")),
        pngChunk("IEND", Buffer.alloc(0)),
      ]);
      expect(hasGps(png)).toBe(true);
      const { buffer, changed } = stripImageMetadata(png);
      expect(changed).toBe(true);
      expect(hasGps(buffer)).toBe(false);
      expect(buffer.includes(Buffer.from("eXIf"))).toBe(false);
      expect(buffer.includes(Buffer.from("IDATpixels"))).toBe(true);
    });
  });

  describe("PNG compressed text", () => {
    it("finds GPS in compressed iTXt XMP and zTXt", () => {
      const xmp = deflateSync(Buffer.from("<x:xmpmeta><exif:GPSLatitude>37,58N</exif:GPSLatitude></x:xmpmeta>"));
      const itxt = Buffer.concat([Buffer.from("XML:com.adobe.xmp\0\x01\x00\0\0", "latin1"), xmp]);
      const ztxt = Buffer.concat([Buffer.from("Comment\0\0", "latin1"), xmp]);
      for (const chunk of [pngChunk("iTXt", itxt), pngChunk("zTXt", ztxt)]) {
        const png = Buffer.concat([PNG_SIG, pngChunk("IHDR", Buffer.alloc(13)), chunk, pngChunk("IEND", Buffer.alloc(0))]);
        expect(hasGps(png)).toBe(true);
        expect(hasGps(stripImageMetadata(png).buffer)).toBe(false);
      }
    });
  });

  describe("WebP", () => {
    it("removes EXIF and XMP chunks and clears their flags", () => {
      const vp8x = Buffer.alloc(10);
      vp8x[0] = 0x08 | 0x04 | 0x10; // EXIF, XMP and alpha flags
      const image = webp([
        riffChunk("VP8X", vp8x),
        riffChunk("VP8L", Buffer.from("pixels")),
        riffChunk("EXIF", exifTiff()),
        riffChunk("XMP ", Buffer.from("GPSLatitude", "latin1")),
      ]);
      expect(hasGps(image)).toBe(true);

      const { buffer, changed } = stripImageMetadata(image);
      expect(changed).toBe(true);
      expect(hasGps(buffer)).toBe(false);
      expect(buffer.readUInt32LE(4)).toBe(buffer.length - 8);
      expect(buffer[20]).toBe(0x10); // only the alpha flag left
      expect(buffer.includes(Buffer.from("VP8Lpixels".slice(0, 4)))).toBe(true);
    });
  });

  it("passes other formats through", () => {
    const gif = Buffer.from("GIF89a....", "latin1");
    expect(hasGps(gif)).toBe(false);
    expect(stripImageMetadata(gif)).toEqual({ buffer: gif, changed: false, supported: false });
  });
});
