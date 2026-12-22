import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import { Nav } from "@/components/layout/nav";
import { Footer } from "@/components/layout/footer";
import { EasterEggs } from "@/components/ui/easter-eggs";
import { AnalyticsProviders } from "@/components/layout/analytics";
import { AnalyticsEvents } from "@/components/layout/analytics-events";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PersonJsonLd, WebSiteJsonLd } from "@/components/layout/json-ld";
import { buildMetadata } from "@/lib/metadata";
import { BackToTop } from "@/components/ui/back-to-top";
import "./globals.css";

// Latina Essential is declared in globals.css. Only the three weights above the fold are
// preloaded: preloading all eight files (~260 KB) delayed the hero image by 2-3 s on mobile.
const PRELOADED_FONTS = ["medium", "bold", "heavy"];

export const metadata: Metadata = {
  ...buildMetadata(),
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  alternates: {
    types: {
      "application/rss+xml": "/feed",
    },
  },
  verification: {
    // Get this from Google Search Console → Settings → Ownership verification → HTML tag
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
  other: {
    "llms.txt": "https://francescoronel.com/llms.txt",
    // Bing Webmaster Tools ownership check (HTML meta tag method). Public by design; keep it
    // or Bing drops the verification
    "msvalidate.01": "9C3D9366DA5BF33A14ABDFAF0A81CED3",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f5f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1012" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  for (const weight of PRELOADED_FONTS) {
    preload(`/fonts/latina-essential-${weight}.woff2`, {
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous",
    });
  }

  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* IndieWeb rel="me" for IndieLogin identity verification */}
        <link rel="me" href="https://github.com/FrancesCoronel" />
        <link rel="me" href="https://bsky.app/profile/francescoronel.bsky.social" />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ThemeProvider>
          <PersonJsonLd />
          <WebSiteJsonLd />
          <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded focus:bg-horchata-900 focus:px-4 focus:py-2 focus:text-white">
            Skip to main content
          </a>
          <Nav />
          <main id="main-content" className="flex-1">{children}</main>
          <Footer />
          <BackToTop />
          <EasterEggs />
          <AnalyticsProviders vercel={Boolean(process.env.VERCEL)} />
          <AnalyticsEvents />
        </ThemeProvider>
      </body>
    </html>
  );
}
