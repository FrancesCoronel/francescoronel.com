import { describe, expect, it } from "vitest";
import { pdfFindings } from "./strip-blob-image-metadata.js";

// Smallest JPEG with an EXIF block pointing at a one-entry GPS IFD
function jpegWithGps(): Buffer {
  const tiff = Buffer.alloc(40);
  tiff.write("MM", 0, "latin1");
  tiff.writeUInt16BE(42, 2);
  tiff.writeUInt32BE(8, 4);
  tiff.writeUInt16BE(1, 8);
  tiff.writeUInt16BE(0x8825, 10);
  tiff.writeUInt16BE(4, 12);
  tiff.writeUInt32BE(1, 14);
  tiff.writeUInt32BE(24, 18);
  tiff.writeUInt16BE(1, 24);
  tiff.writeUInt16BE(0x0001, 26);
  const payload = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]);
  const app1 = Buffer.from([0xff, 0xe1, 0, 0]);
  app1.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), app1, payload, Buffer.from([0xff, 0xda, 0, 2, 0xff, 0xd9])]);
}

function pdf(...parts: (string | Buffer)[]): Buffer {
  return Buffer.concat([Buffer.from("%PDF-1.7\n"), ...parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : p)), Buffer.from("\n%%EOF")]);
}

describe("pdfFindings", () => {
  it("flags a photo inside the PDF that still has GPS", () => {
    const file = pdf("1 0 obj << /Subtype /Image /Filter /DCTDecode >> stream\n", jpegWithGps(), "\nendstream endobj");
    expect(pdfFindings(file)).toContain("embedded photo with GPS");
  });

  it("flags author and XMP fields without echoing their values", () => {
    const file = pdf("<< /Author (Someone) /Creator (Keynote) >>", "<x:xmpmeta xmlns:x='adobe:ns:meta/'></x:xmpmeta>");
    const notes = pdfFindings(file);
    expect(notes).toEqual(["author field", "XMP metadata"]);
    expect(notes.join(" ")).not.toContain("Someone");
  });

  it("ignores an empty author and a clean PDF", () => {
    expect(pdfFindings(pdf("<< /Author () /Creator (Google) >>"))).toEqual([]);
  });
});
