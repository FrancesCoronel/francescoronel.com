import type { Metadata } from "next";

export const YEARS_OF_EXPERIENCE = new Date().getFullYear() - 2017;

export const siteConfig = {
  title: "Frances Coronel",
  description:
    "Frances Coronel is a Senior Software Engineer on Slack's Agentic SDLC team. She writes and speaks about how companies adopt agentic AI across the whole software lifecycle, for engineers and everyone else.",
  siteUrl: "https://francescoronel.com",
  author: "Frances Coronel",
  social: {
    twitter: "@FrancesCoronel",
    github: "FrancesCoronel",
    linkedin: "francescoronel",
  },
};

/** Frances's headshot, one photo everywhere (hero, About, post author box, JSON-LD). Square crop of the speaker kit portrait. */
export const HEADSHOT = {
  src: "/images/frances-coronel-headshot-square.jpg",
  alt: "Frances Coronel",
  width: 768,
  height: 768,
};

const defaultOgImage = {
  url: `${siteConfig.siteUrl}/images/og/home.jpg`,
  width: 1200,
  height: 630,
  alt: "Frances Coronel",
};

/** Every file in public/images/og/ is exactly this size (lib/metadata.test.ts checks). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** A 1200x630 share image from public/images/og/, declared with its real size. */
export function pageOgImage(path: `/images/og/${string}`): OgImage {
  return { url: path, ...OG_IMAGE_SIZE };
}

type OgImage = { url: string; width?: number; height?: number };

interface BuildMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  /**
   * The share image. Pass `pageOgImage()` for a 1200x630 file, or a plain URL
   * (a logo, a featured image) whose size isn't known: it's declared without a
   * width and height, since a wrong size makes LinkedIn and X crop it badly.
   * `false` leaves images out so a segment's opengraph-image file supplies them.
   */
  ogImage?: string | OgImage | false;
  ogType?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
  robots?: Metadata["robots"];
  /** Path of the page's Markdown twin, advertised as <link rel="alternate" type="text/markdown"> */
  markdownPath?: string;
}

export function buildMetadata({
  title,
  description,
  path,
  ogImage,
  ogType = "website",
  publishedTime,
  modifiedTime,
  robots,
  markdownPath,
}: BuildMetadataOptions = {}): Metadata {
  const url = path ? `${siteConfig.siteUrl}${path}` : siteConfig.siteUrl;
  const metaTitle = title || siteConfig.title;
  const metaDescription = description || siteConfig.description;
  const images =
    ogImage === false
      ? undefined
      : ogImage
        ? [{ ...(typeof ogImage === "string" ? { url: ogImage } : ogImage), alt: metaTitle }]
        : [defaultOgImage];

  return {
    metadataBase: new URL(siteConfig.siteUrl),
    title: title
      ? title
      : { default: siteConfig.title, template: `%s | ${siteConfig.title}` },
    description: metaDescription,
    // Pages that set a canonical replace the layout's whole `alternates`, so the
    // RSS autodiscovery link has to be repeated here or it drops off every page.
    alternates: {
      ...(path ? { canonical: url } : {}),
      types: {
        "application/rss+xml": "/feed",
        ...(markdownPath ? { "text/markdown": `${siteConfig.siteUrl}${markdownPath}` } : {}),
      },
    },
    openGraph: {
      type: ogType,
      locale: "en_US",
      url,
      siteName: siteConfig.title,
      title: metaTitle,
      description: metaDescription,
      ...(images ? { images } : {}),
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      creator: siteConfig.social.twitter,
      title: metaTitle,
      description: metaDescription,
      ...(images ? { images } : {}),
    },
    robots: robots ?? { index: true, follow: true },
  };
}
