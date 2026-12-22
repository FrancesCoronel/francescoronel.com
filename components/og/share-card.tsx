import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { HEADSHOT } from "@/lib/metadata";
import { SHARE_CARD_SIZE, shareCardTitle, shareCardTitleSize } from "@/lib/share-card";

// Colors from design-tokens/tokens.json (light palette): horchata-50 page,
// horchata-100 warm section, horchata-700 brick accent, navy-900 ink.
const PAGE = "#f9f5f3";
const WARM = "#f0ebe9";
const BRICK = "#9e2b25";
const INK = "#253137";
const MUTED = "#415c63"; // navy-600, ink-muted

async function loadAssets() {
  const root = process.cwd();
  const [heavy, medium, headshot] = await Promise.all([
    readFile(join(root, "components/og/fonts/latina-essential-heavy.woff")),
    readFile(join(root, "components/og/fonts/latina-essential-medium.woff")),
    readFile(join(root, "public", HEADSHOT.src)),
  ]);
  return {
    heavy,
    medium,
    headshot: `data:image/jpeg;base64,${headshot.toString("base64")}`,
  };
}

/**
 * The 1200x630 JPEG share card that posts and /speaking render from their
 * opengraph-image files, so LinkedIn and X show it whole instead of cropping.
 * Posts with a featured image show that image; the rest get a title card
 * (brick label, title, Frances's name and headshot).
 */
export async function renderShareCard({
  label,
  title,
  image,
}: {
  label: string;
  title: string;
  /** A post's featured image (site path or URL). When it loads, the card shows it instead. */
  image?: string;
}): Promise<Response> {
  const photo = image ? await renderPhotoCard(image) : null;
  const card = photo ?? (await toJpeg(await renderTitleCard({ label, title })));
  return new Response(new Uint8Array(card), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}

const QUALITY = 82;
// A 600px-wide or 400px-tall image is the smallest that still looks sharp on the card
const MAX_UPSCALE = 1.6;
const IMAGE_FETCH_TIMEOUT_MS = 5_000;

async function toJpeg(png: Response): Promise<Buffer> {
  return sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: QUALITY, mozjpeg: true }).toBuffer();
}

async function loadImage(src: string): Promise<Buffer> {
  if (src.startsWith("/")) return readFile(join(process.cwd(), "public", decodeURI(src)));
  // Cards render while a link-preview crawler waits, so give up early and use the title card
  const res = await fetch(src, { signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${res.status} ${src}`);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * The featured image, shown whole: scaled to fit 1200x630 over a blurred,
 * slightly dimmed copy of itself that fills the rest. A wide image fills
 * nearly the whole card; a tall one sits in the middle. Null when the image
 * can't be loaded, so the caller falls back to the title card.
 */
async function renderPhotoCard(src: string): Promise<Buffer | null> {
  try {
    const input = await loadImage(src);
    const { width, height } = SHARE_CARD_SIZE;
    const meta = await sharp(input).metadata();
    // Logos and thumbnails would come out blurry when scaled up to the card
    const scale = Math.min(width / meta.width, height / meta.height);
    if (scale > MAX_UPSCALE) return null;
    const backdrop = await sharp(input)
      .flatten({ background: PAGE })
      .resize(Math.round(width / 8), Math.round(height / 8), { fit: "cover" })
      .blur(3)
      .modulate({ brightness: 0.85 })
      .resize(width, height)
      .toBuffer();
    const photo = await sharp(input)
      .flatten({ background: PAGE })
      .resize(width, height, { fit: "inside" })
      .toBuffer();
    return await sharp(backdrop)
      .composite([{ input: photo, gravity: "center" }])
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer();
  } catch (error) {
    console.warn(`Share card: using the title card, featured image failed (${String(error)})`);
    return null;
  }
}

/** The title card for posts without a featured image, and for /speaking. */
async function renderTitleCard({ label, title: rawTitle }: { label: string; title: string }) {
  const { heavy, medium, headshot } = await loadAssets();
  const title = shareCardTitle(rawTitle);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: PAGE,
          borderTop: `14px solid ${BRICK}`,
          fontFamily: "Latina Essential",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 48px 60px 72px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 26,
                fontWeight: 500,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: BRICK,
              }}
            >
              {label}
            </div>
            <div
              style={{
                marginTop: 22,
                fontSize: shareCardTitleSize(title),
                fontWeight: 900,
                lineHeight: 1.08,
                color: INK,
                display: "block",
                lineClamp: 4,
              }}
            >
              {title}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ width: 48, height: 6, backgroundColor: BRICK, marginRight: 20 }} />
            <div style={{ fontSize: 30, fontWeight: 900, color: INK }}>Frances Coronel</div>
            <div style={{ fontSize: 26, fontWeight: 500, color: MUTED, marginLeft: 18 }}>
              francescoronel.com
            </div>
          </div>
        </div>
        <div
          style={{
            width: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: WARM,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
          <img
            src={headshot}
            alt=""
            width={300}
            height={300}
            style={{ borderRadius: 9999, border: `8px solid ${BRICK}` }}
          />
        </div>
      </div>
    ),
    {
      ...SHARE_CARD_SIZE,
      fonts: [
        { name: "Latina Essential", data: heavy, weight: 900, style: "normal" },
        { name: "Latina Essential", data: medium, weight: 500, style: "normal" },
      ],
    },
  );
}
