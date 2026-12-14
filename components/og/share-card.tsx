import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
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
 * The 1200x630 share card: a small brick label, the title, Frances's name and
 * her headshot on the right. Posts and /speaking render it from their
 * opengraph-image files, so LinkedIn and X show the whole card uncropped.
 */
export async function renderShareCard({ label, title: rawTitle }: { label: string; title: string }) {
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
