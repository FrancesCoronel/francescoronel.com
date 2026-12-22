import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import dedupRedirects from "./scripts/dedup-redirects.json";

/**
 * Posts that were merged into or renamed to another post: [old slug, kept slug].
 * Each gets a redirect for the HTML page and for its /posts/<slug>.md Markdown copy.
 */
const movedPosts: [string, string][] = [
  ["byteboard-candidate-actions", "client-platform-candidate-actions"],
  ["byteboard-interview-hub", "pre-interview-comms-interview-hub-revamp"],
  ["byteboard-skills-report-redesign", "skills-report-redesign"],
  ["byteboard-zero-state-dashboard", "zero-state-dashboard"],
  ["fullstack-academy", "fullstack-academy-3"],
  // duplicate posts removed in the 2026-11 tag audit
  ["onward-maintainer-framework", "onward-a-framework-for-maintaining-maintainers"],
  ["fullstack-academy-alumni-spotlight", "course-report-alumni-spotlight"],
  ["pacific-shores-shuttle", "pacific-shores-shuttle-app"],
  // same-title duplicates (Webflow and WordPress imports) merged 2026-12
  ["a-vegas-tale-2", "a-vegas-tale"],
  ["girl-develop-it-2", "girl-develop-it"],
  ["fullstack-academy-summer-of-code", "fullstack-academy-3"],
  ["giving-back", "becoming-an-open-source-project-sponsor"],
  ["giving-back-2", "giving-back-to-the-pirate-bay"],
  ["im-obsessed-with-labs", "im-obsessed-with-labs-f3e5b"],
  // duplicate post merged in the 2026-12 Search Console audit
  ["ai-dev-tools-night-salesforce-tower", "bringing-builders-together-ai-dev-tools-night-at-salesforce-tower"],
  // project page and its WordPress write-up merged 2026-12
  ["techquerias-job-board", "techqueria-job-board"],
];

function contentSecurityPolicy() {
  return [
    "default-src 'self'",
    // Next.js requires unsafe-inline for hydration scripts; wasm-unsafe-eval lets Pagefind
    // search compile its WebAssembly; full unsafe-eval only for dev HMR
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""} https://app.cal.com https://va.vercel-scripts.com`,
    "style-src 'self' 'unsafe-inline'",
    // Images come from many external CDNs across 665 blog posts
    "img-src 'self' data: https:",
    "font-src 'self'",
    // API calls: Vercel Analytics/Speed Insights, Buttondown newsletter
    `connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com https://o188643.ingest.us.sentry.io`,
    // Cal.com booking embed + YouTube/Instagram/Spotify MDX embeds
    `frame-src https://cal.com https://app.cal.com https://www.youtube.com https://www.instagram.com https://open.spotify.com`,
    "object-src 'none'",
    "base-uri 'self'",
  ].join("; ");
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: contentSecurityPolicy() },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Inline Vercel's environment (production, preview, development) into the
  // browser bundle so client-side Sentry events carry the right environment.
  env: {
    NEXT_PUBLIC_VERCEL_ENV: process.env.VERCEL_ENV ?? "",
  },
  // Vercel previews and GitHub Actions builds skip the type check (about 12s
  // on a 4-core runner, in each of the ~10 jobs that build the site): the ci
  // job runs `npm run typecheck` on every PR, and production builds still check.
  typescript: {
    ignoreBuildErrors: process.env.VERCEL_ENV === "preview" || process.env.GITHUB_ACTIONS === "true",
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Font files never change in place; rename the file if a font is ever updated
      {
        source: "/fonts/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  images: {
    // AVIF first, WebP fallback. Quality 90 keeps photos visually lossless; next/image
    // never upscales, and srcset serves 2x sizes so retina screens stay sharp.
    formats: ["image/avif", "image/webp"],
    qualities: [70, 90],
    remotePatterns: [
      // Webflow CDN (current image hosting)
      { protocol: "https", hostname: "cdn.prod.website-files.com" },
      { protocol: "https", hostname: "uploads-ssl.webflow.com" },
      // WordPress
      { protocol: "https", hostname: "fvcproductions39789812.wordpress.com" },
      { protocol: "https", hostname: "fvcproductions.files.wordpress.com" },
      // Common external image hosts found in blog content
      { protocol: "https", hostname: "i.stack.imgur.com" },
      { protocol: "https", hostname: "cdn-images-1.medium.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "media.githubusercontent.com" },
      { protocol: "https", hostname: "pbs.twimg.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "github.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
      { protocol: "https", hostname: "www.scdn.co" },
      { protocol: "https", hostname: "www.themebeta.com" },
      { protocol: "https", hostname: "tf-assets-prod.s3.amazonaws.com" },
      { protocol: "https", hostname: "s3-us-west-2.amazonaws.com" },
      { protocol: "https", hostname: "knightfoundation.imgix.net" },
      { protocol: "https", hostname: "ph-files.imgix.net" },
      { protocol: "https", hostname: "raw.githubusercontent.com" },
      { protocol: "https", hostname: "logo.clearbit.com" },
      { protocol: "https", hostname: "www.apprenticeships.me" },
      { protocol: "https", hostname: "static1.squarespace.com" },
      { protocol: "https", hostname: "www.engjobsearch.com" },
      { protocol: "https", hostname: "ktebrbhzg9wasky1.public.blob.vercel-storage.com" },
      // Vercel Blob (new store, migrated 2025)
      { protocol: "https", hostname: "gzqhczl3ehdy3foa.public.blob.vercel-storage.com" },
    ],
  },
  async rewrites() {
    return {
      // /posts/<slug>.md serves the post as Markdown (app/posts-md/[slug]/route.ts).
      // beforeFiles so it wins over the /posts/[slug] page.
      beforeFiles: [{ source: "/posts/:slug.md", destination: "/posts-md/:slug" }],
    };
  },
  async redirects() {
    return [
      // Short link for slides and email signatures
      { source: "/invite", destination: "/speaking?ref=invite-link#invite", permanent: false },

      // Old headshot files, kept working for profiles and caches that still point at them
      { source: "/images/headshot.png", destination: "/images/frances-coronel-headshot-square.jpg", permanent: true },
      { source: "/images/assets/frances-headshot.png", destination: "/images/frances-coronel-headshot-square.jpg", permanent: true },

      // ── Unified /posts namespace ───────────────────────────
      // More specific blog post exceptions must come BEFORE the wildcard catch-all

      // Mentee posts → /mentoring (must be before the /blog/:slug wildcard)
      ...[
        "abel-regaldo", "adil-minocherhomjee", "adilene-constante", "amber-sharma",
        "brenda-sukh", "brian-martinez", "carly-gordon", "cherri-hartigan",
        "enrique-novoa", "eunji-song", "jasmine-anderson", "kanad-bahalkar",
        "kelaiya-parikah", "lavie-ruan", "linda-xiong", "lupita-davila",
        "mariela-p-smith", "matthew-ma", "maximilian-hofer", "melhjingoy-david",
        "mike-jonas", "neil-scheuermann", "oscar-parra", "pak-chu",
        "paul-do", "pauly-quintero", "ronnie-brown", "roya-lofti",
        "simran-anand", "simran-kaur-anand", "steven-shen",
        "theerut-foongkiatcharoen", "undisclosed-female", "undisclosed-male",
        "valeria-oshiro", "wen-tran",
      ].map((slug) => ({
        source: `/blog/${slug}`,
        destination: "/mentoring",
        permanent: true,
      })),

      { source: "/blog/chris-lanus", destination: "/testimonials/chris-lanus", permanent: true },
      { source: "/blog/gabriel-rowe", destination: "/testimonials/gabriel-rowe", permanent: true },
      { source: "/blog/franklin-lee", destination: "/testimonials/franklin-lee", permanent: true },
      { source: "/blog/angel-riera", destination: "/testimonials/angel-riera", permanent: true },

      // Hugo/WordPress date-based blog URLs: /blog/YYYY/MM/DD/slug → /posts/slug
      // (top-level /:year/:month/:day/:slug is handled separately below)
      { source: "/blog/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug", destination: "/posts/:slug", permanent: true },
      { source: "/blog/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug/", destination: "/posts/:slug", permanent: true },

      { source: "/blog/:slug", destination: "/posts/:slug", permanent: true },
      { source: "/projects/:slug", destination: "/posts/:slug", permanent: true },
      { source: "/projects", destination: "/work", permanent: true },
      { source: "/portfolio", destination: "/work", permanent: true },

      // ── Merged and renamed posts (HTML and .md) ──────────
      ...movedPosts.flatMap(([from, to]) => [
        { source: `/posts/${from}`, destination: `/posts/${to}`, permanent: true },
        { source: `/posts/${from}.md`, destination: `/posts/${to}.md`, permanent: true },
      ]),

      // ── /blog and /newsletter → /posts ────────────────────
      { source: "/blog", destination: "/posts", permanent: true },
      { source: "/newsletter", destination: "/posts", permanent: true },

      // ── Index routes that redirect to about page sections ─────
      { source: "/experience", destination: "/about#experience", permanent: true },
      { source: "/education", destination: "/about#education", permanent: true },
      { source: "/awards", destination: "/about#awards", permanent: true },
      { source: "/awards/:slug", destination: "/about#awards", permanent: true },
      // ── Webflow CMS template URL patterns ─────────────────
      {
        source: "/detail_blog/:slug",
        destination: "/posts/:slug",
        permanent: true,
      },
      {
        source: "/detail_testimonials/:slug",
        destination: "/testimonials",
        permanent: true,
      },
      {
        source: "/detail_organizations/:slug",
        destination: "/organizations",
        permanent: true,
      },
      {
        source: "/detail_awards/:slug",
        destination: "/awards/:slug",
        permanent: true,
      },
      {
        source: "/detail_work-experiences/:slug",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/detail_educational-institutions/:slug",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/detail_categories/:slug",
        destination: "/categories/:slug",
        permanent: true,
      },
      {
        source: "/detail_tags/:slug",
        destination: "/tags/:slug",
        permanent: true,
      },

      // ── Hugo v2/v3 date-based permalink patterns ──────────
      // fvcproductions.com used /:year/:month/:day/:title/
      {
        source: "/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug",
        destination: "/posts/:slug",
        permanent: true,
      },
      {
        source: "/:year(\\d{4})/:month(\\d{2})/:day(\\d{2})/:slug/",
        destination: "/posts/:slug",
        permanent: true,
      },
      // Two-segment date patterns (WordPress-style /YYYY/MM/slug)
      {
        source: "/:year(\\d{4})/:month(\\d{2})/:slug",
        destination: "/posts/:slug",
        permanent: true,
      },

      // ── Hugo content directory patterns ───────────────────
      // Hugo v2 used content/adventures/; Hugo v3 used /posts/ (now canonical, no redirect needed)
      {
        source: "/adventures/:slug",
        destination: "/posts/:slug",
        permanent: true,
      },
      {
        source: "/adventures/:slug/",
        destination: "/posts/:slug",
        permanent: true,
      },

      // ── Webflow-only categories (not in new site) ─────────
      // These were Webflow CMS category slugs that don't map to any new category.
      // Google has indexed them — redirect to /blog to preserve link equity.
      {
        source: "/categories/cultura",
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/categories/code-career",
        destination: "/blog",
        permanent: true,
      },

      // ── Category consolidation redirects ──────────────────
      // mentoring had 0 posts as a category (exists only as a tag)
      { source: "/categories/mentoring", destination: "/categories", permanent: true },
      // newsletter folded into blog
      { source: "/categories/newsletter", destination: "/categories/blog", permanent: true },
      // programs + philanthropy merged into community
      { source: "/categories/programs", destination: "/categories/community", permanent: true },
      { source: "/categories/philanthropy", destination: "/categories/community", permanent: true },
      // Webflow spelled this slug "philanthrophy"
      { source: "/categories/philanthrophy", destination: "/categories/community", permanent: true },

      // ── Tag consolidation redirects ────────────────────────
      // canonical: latinos-in-tech (renamed from latinx-in-tech 2026-11)
      { source: "/tags/latinx-in-tech", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/latina-in-tech", destination: "/tags/latinos-in-tech", permanent: true },
      // webflow hash-slug duplicates
      { source: "/tags/mentoring-087f7", destination: "/tags/mentoring", permanent: true },
      { source: "/tags/design-systems-c4aed", destination: "/tags/design-systems", permanent: true },
      // 2026-11 tag audit: merged tags go to the tag that replaced them
      { source: "/tags/ai-agents", destination: "/tags/ai", permanent: true },
      { source: "/tags/developer-productivity", destination: "/tags/developer-tips", permanent: true },
      { source: "/tags/yearly-reflection", destination: "/tags/personal-life", permanent: true },
      { source: "/tags/job-board", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/employee-resource-group", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/customer-acquisition", destination: "/tags/growth-engineering", permanent: true },
      // dropped tags that repeated a category go to that category
      { source: "/tags/event-recap", destination: "/categories/events", permanent: true },
      { source: "/tags/conference", destination: "/categories/events", permanent: true },
      { source: "/tags/talks", destination: "/categories/speaking", permanent: true },
      { source: "/tags/community", destination: "/categories/community", permanent: true },
      { source: "/tags/podcast", destination: "/categories/podcast", permanent: true },
      { source: "/tags/latest-updates", destination: "/posts", permanent: true },
      // one-off tags
      { source: "/tags/mobile", destination: "/tags/software-engineering", permanent: true },
      // empty Webflow tags that were still published when Webflow was retired
      { source: "/tags/webinars", destination: "/categories/events", permanent: true },
      { source: "/tags/linkedin-audio", destination: "/categories/events", permanent: true },
      { source: "/tags/company-retreat", destination: "/categories/events", permanent: true },
      { source: "/tags/nonprofit", destination: "/categories/community", permanent: true },
      { source: "/tags/elementary-school", destination: "/categories/community", permanent: true },
      { source: "/tags/latinas", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/latinx-heritage-month", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/hispanic-heritage-month", destination: "/tags/latinos-in-tech", permanent: true },
      { source: "/tags/first-generation", destination: "/tags/diversity-and-inclusion", permanent: true },
      { source: "/tags/remote-work", destination: "/tags/career-advice", permanent: true },
      { source: "/tags/layoffs", destination: "/tags/career-advice", permanent: true },
      { source: "/tags/day-in-the-life", destination: "/tags/career-advice", permanent: true },
      { source: "/tags/technical-interview", destination: "/tags/career-advice", permanent: true },
      { source: "/tags/executive-coaching", destination: "/tags/mentoring", permanent: true },
      { source: "/tags/fellowship", destination: "/tags/scholarships", permanent: true },
      { source: "/tags/judge", destination: "/tags/hackathon", permanent: true },
      { source: "/tags/components", destination: "/tags/design-systems", permanent: true },
      { source: "/tags/forms", destination: "/tags/growth-engineering", permanent: true },
      { source: "/tags/lead-generation", destination: "/tags/growth-engineering", permanent: true },
      { source: "/tags/enterprise", destination: "/tags/growth-engineering", permanent: true },
      // Old Webflow and Hugo tags Search Console still reports as 404 (2026-12 check)
      { source: "/tags/claude", destination: "/tags/ai", permanent: true },
      { source: "/tags/ai-tools", destination: "/tags/ai", permanent: true },
      { source: "/tags/artificial-intelligence", destination: "/tags/ai", permanent: true },
      { source: "/tags/artificially-intelligent", destination: "/tags/ai", permanent: true },
      { source: "/tags/agentforce", destination: "/tags/ai", permanent: true },
      { source: "/tags/ai2", destination: "/tags/ai", permanent: true },
      { source: "/tags/aaai-2015", destination: "/tags/ai", permanent: true },
      { source: "/tags/ibm-watson", destination: "/tags/ai", permanent: true },
      { source: "/tags/ibm-watson-research", destination: "/tags/ai", permanent: true },
      { source: "/tags/oren-etzioni", destination: "/tags/ai", permanent: true },
      { source: "/tags/technological-unemployment", destination: "/tags/ai", permanent: true },
      { source: "/tags/robocup", destination: "/tags/school-project", permanent: true },
      { source: "/tags/robocup-soccer", destination: "/tags/school-project", permanent: true },
      { source: "/tags/human-robot-collaboration", destination: "/tags/school-project", permanent: true },
      { source: "/tags/affordance-models", destination: "/tags/school-project", permanent: true },
      { source: "/tags/integrated-systems", destination: "/tags/school-project", permanent: true },
      { source: "/tags/research", destination: "/tags/school-project", permanent: true },
      { source: "/tags/csail", destination: "/tags/school-project", permanent: true },
      { source: "/tags/mit", destination: "/tags/school-project", permanent: true },
      { source: "/tags/georgia-tech", destination: "/tags/school-project", permanent: true },
      { source: "/tags/ut-austin", destination: "/tags/school-project", permanent: true },
      { source: "/tags/gates", destination: "/tags/school-project", permanent: true },
      { source: "/tags/academia", destination: "/tags/school-project", permanent: true },
      { source: "/tags/human-computer-interaction", destination: "/tags/school-project", permanent: true },
      { source: "/tags/crowd", destination: "/tags/school-project", permanent: true },
      { source: "/tags/crowdsourcing", destination: "/tags/school-project", permanent: true },
      { source: "/tags/crowdsourced-map", destination: "/tags/school-project", permanent: true },
      { source: "/tags/ourced", destination: "/tags/school-project", permanent: true },
      { source: "/tags/ourcing", destination: "/tags/school-project", permanent: true },
      { source: "/tags/bootcamp.me", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/coding-bootcamp-map", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/coding-bootcamps", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/map-of-coding-bootcamps", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/map-me", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/mapme", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/google-map", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/makersquare", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/fullstack", destination: "/tags/bootcamp", permanent: true },
      { source: "/tags/hrdevfest", destination: "/categories/events", permanent: true },
      { source: "/tags/hampton-roads-devfest", destination: "/categories/events", permanent: true },
      { source: "/tags/developer-festival", destination: "/categories/events", permanent: true },
      { source: "/tags/web-design-talk", destination: "/categories/events", permanent: true },
      { source: "/tags/operation-smile", destination: "/categories/community", permanent: true },
      { source: "/tags/op-smile", destination: "/categories/community", permanent: true },
      { source: "/tags/high-school-volunteering", destination: "/categories/community", permanent: true },
      { source: "/tags/maury-high-school", destination: "/categories/community", permanent: true },
      { source: "/tags/high-school", destination: "/categories/community", permanent: true },
      { source: "/tags/norfolk-virginia", destination: "/categories/community", permanent: true },
      { source: "/tags/dotfiles", destination: "/tags/developer-tips", permanent: true },
      { source: "/tags/github", destination: "/tags/developer-tips", permanent: true },
      { source: "/tags/what-i-use", destination: "/uses", permanent: true },
      { source: "/tags/laptop", destination: "/uses", permanent: true },
      { source: "/tags/monitor", destination: "/uses", permanent: true },
      { source: "/tags/hardware", destination: "/uses", permanent: true },
      { source: "/tags/software", destination: "/tags/software-engineering", permanent: true },
      { source: "/tags/tech", destination: "/tags/software-engineering", permanent: true },
      { source: "/tags/travel", destination: "/tags/personal-life", permanent: true },
      { source: "/tags/flights", destination: "/tags/personal-life", permanent: true },
      { source: "/tags/super-shuttle", destination: "/tags/personal-life", permanent: true },
      { source: "/tags/mario", destination: "/tags/personal-life", permanent: true },
      { source: "/tags/fvcproductions", destination: "/about", permanent: true },

      // ── WordPress upload/admin paths ──────────────────────
      // PDFs that posts offered for download, restored under /files/ (must come before the catch-all below)
      { source: "/wp-content/uploads/2018/09/HorizonsOne-ProgramOverview.pdf", destination: "/files/horizons-one-program-overview.pdf", permanent: true },
      { source: "/wp-content/uploads/2018/09/Horizons_Immersive.pdf", destination: "/files/horizons-immersive.pdf", permanent: true },
      { source: "/wp-content/uploads/2020/10/The-Unsuspecting-Beauty-Complexity-of-Web-Forms-Presenter-Notes.pdf", destination: "/files/web-forms-talk-presenter-notes.pdf", permanent: true },
      { source: "/wp-content/uploads/2020/10/The-Unsuspecting-Beauty-Complexity-of-Web-Forms.pdf", destination: "/files/web-forms-talk-slides.pdf", permanent: true },
      { source: "/wp-content/uploads/2020/11/Frances-CEN-Bootcamp-Certificate.pdf", destination: "/files/cen-leadership-bootcamp-certificate.pdf", permanent: true },
      { source: "/wp-content/uploads/2021/11/2021-01-21-Asana-Learning-Talk.pdf", destination: "/files/2021-01-21-asana-learning-talk.pdf", permanent: true },
      { source: "/wp-content/uploads/2022/11/2020-09-24-Conexion-y-Cultura-con-Asana.pdf", destination: "/files/2020-09-24-conexion-y-cultura-con-asana.pdf", permanent: true },
      { source: "/wp-content/uploads/2022/12/2021-07-16-Acceptance-Letter-Aspen.pdf", destination: "/files/2021-07-16-aspen-acceptance-letter.pdf", permanent: true },
      { source: "/wp-content/uploads/2022/12/2021-09-18-Aspen-Institute-Executive-Leadership-Seminar_-Screenplay-for-_Antigone_.pdf", destination: "/files/2021-09-18-aspen-seminar-antigone-screenplay.pdf", permanent: true },
      { source: "/wp-content/uploads/2022/12/Fuego-ERG-Best-Practices.pdf", destination: "/files/fuego-erg-best-practices.pdf", permanent: true },
      { source: "/wp-content/uploads/2022/12/Overview-of-Techqueria-for-Signifyd-_-Frances-Coronel.pdf", destination: "/files/techqueria-overview-for-signifyd.pdf", permanent: true },
      // Old WordPress file paths — redirect to home so they don't 404 and bleed crawl budget
      {
        source: "/wp-content/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-includes/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/wp-admin/:path*",
        destination: "/",
        permanent: true,
      },

      // ── Trailing slash normalization ──────────────────────
      {
        source: "/blog/:slug/",
        destination: "/blog/:slug",
        permanent: true,
      },
      {
        source: "/categories/:slug/",
        destination: "/categories/:slug",
        permanent: true,
      },
      {
        source: "/tags/:slug/",
        destination: "/tags/:slug",
        permanent: true,
      },

      // ── RSS / Feed redirects ─────────────────────────────
      {
        source: "/feed.xml",
        destination: "/feed",
        permanent: true,
      },
      {
        source: "/rss",
        destination: "/feed",
        permanent: true,
      },
      {
        source: "/rss.xml",
        destination: "/feed",
        permanent: true,
      },
      {
        source: "/index.xml",
        destination: "/feed",
        permanent: true,
      },

      // ── Old page paths ───────────────────────────────────
      {
        source: "/hire-me",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/resume",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/colophon",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/services",
        destination: "/mentoring",
        permanent: true,
      },
      // ── Portfolio/Projects → Work ─────────────────────────
      { source: "/blog/hire-me", destination: "/projects/hire-me", permanent: true },
      {
        source: "/blog/salesforce-day-1-web-campaign",
        destination: "/projects/salesforce-day-1-web-campaign",
        permanent: true,
      },

      // ── Duplicate WordPress posts → Webflow canonical slugs ──
      { source: "/blog/im-obsessed-with-labs", destination: "/blog/im-obsessed-with-labs-f3e5b", permanent: true },
      { source: "/blog/mindot-tour", destination: "/blog/mindot-tour-2", permanent: true },
      { source: "/blog/new-epoch-new-exploits-%f0%9f%98%88", destination: "/posts/new-epoch-new-exploits", permanent: true },
      { source: "/blog/new-epoch-new-exploits-f0-9f-98-88", destination: "/posts/new-epoch-new-exploits", permanent: true },
      { source: "/blog/smash-academy-at-stanford-%f0%9f%8e%93", destination: "/posts/smash-academy-at-stanford", permanent: true },
      { source: "/blog/smash-academy-at-stanford-f0-9f-8e-93", destination: "/posts/smash-academy-at-stanford", permanent: true },
      { source: "/posts/new-epoch-new-exploits-%f0%9f%98%88", destination: "/posts/new-epoch-new-exploits", permanent: true },
      { source: "/posts/new-epoch-new-exploits-f0-9f-98-88", destination: "/posts/new-epoch-new-exploits", permanent: true },
      { source: "/posts/smash-academy-at-stanford-%f0%9f%8e%93", destination: "/posts/smash-academy-at-stanford", permanent: true },
      { source: "/posts/smash-academy-at-stanford-f0-9f-8e-93", destination: "/posts/smash-academy-at-stanford", permanent: true },

      // ── Old Hugo/Webflow bootcamp interview slugs (404s in Search Console) ──
      // /blog/... and /blog/:year/:month/:day/... already forward to /posts/:slug, so match there.
      { source: "/posts/my-experience-with-fullstack-academy-of-code", destination: "/posts/interview-with-fullstack-academy-of-code", permanent: true },
      { source: "/posts/experience-with-devleague", destination: "/posts/interview-with-devleague", permanent: true },
      { source: "/posts/interview-devleague", destination: "/posts/interview-with-devleague", permanent: true },
      { source: "/posts/interview-hack-reactor", destination: "/posts/interview-with-hack-reactor", permanent: true },
      { source: "/posts/interview-maker-square", destination: "/posts/interview-with-makersquare", permanent: true },
      // Old Hugo URL whose 💻 got cut to three bytes; 746 visitors hit it in Aug to Nov 2026
      { source: "/posts/my-experience-with-makersquare-%f0%9f%92", destination: "/posts/interview-with-makersquare", permanent: true },
      { source: "/posts/my-experience-with-makersquare-%F0%9F%92", destination: "/posts/interview-with-makersquare", permanent: true },
      { source: "/posts/my-experience-with-makersquare-%f0%9f%92%bb", destination: "/posts/interview-with-makersquare", permanent: true },
      { source: "/posts/my-experience-with-makersquare-f0-9f-92", destination: "/posts/interview-with-makersquare", permanent: true },
      { source: "/posts/my-experience-with-makersquare", destination: "/posts/interview-with-makersquare", permanent: true },
      { source: "/posts/interview-coding-dojo", destination: "/posts/interview-with-coding-dojo", permanent: true },
      // Retired category slugs
      { source: "/categories/tech-queens-podcast", destination: "/categories/podcast", permanent: true },
      { source: "/categories/education", destination: "/categories", permanent: true },

      // ── Blog posts migrated to projects ──────────────────
      { source: "/blog/fullstack-academy-3", destination: "/projects/fullstack-academy", permanent: true },
      // Slack work projects. /blog/:slug above already forwards to /posts/:slug,
      // so renamed ones match on /posts (the /blog entries here never fire).
      { source: "/blog/contact-sales-form", destination: "/projects/contact-sales-form", permanent: true },
      { source: "/blog/slack-interactive-demo-homepage", destination: "/projects/slack-interactive-demo-homepage", permanent: true },
      { source: "/blog/slack-native-app-homepage", destination: "/projects/slack-native-app-homepage", permanent: true },
      { source: "/blog/slack-immersive-homepage", destination: "/projects/slack-immersive-homepage", permanent: true },
      { source: "/blog/slack-simplified-homepage", destination: "/projects/slack-simplified-homepage", permanent: true },
      { source: "/blog/university-recruiting-page", destination: "/projects/university-recruiting-page", permanent: true },
      { source: "/posts/new-enterprise-page", destination: "/posts/slack-enterprise-page", permanent: true },
      { source: "/posts/refreshed-downloads-experience-on-slack-com", destination: "/posts/slack-downloads-page", permanent: true },
      { source: "/blog/slack-partner-referral-form", destination: "/projects/slack-partner-referral-form", permanent: true },
      { source: "/posts/consent-updates-on-slack-com-forms", destination: "/posts/slack-com-consent-updates", permanent: true },
      { source: "/posts/slack-com-webinar-form-registration", destination: "/posts/slack-com-webinar-form", permanent: true },
      { source: "/posts/lists-feature-launch-files-column", destination: "/posts/slack-lists-files-column", permanent: true },
      // Byteboard work projects
      { source: "/blog/skills-report-redesign", destination: "/projects/byteboard-skills-report-redesign", permanent: true },
      { source: "/blog/client-platform-candidate-actions", destination: "/projects/byteboard-candidate-actions", permanent: true },
      { source: "/blog/pre-interview-comms-interview-hub-revamp", destination: "/projects/byteboard-interview-hub", permanent: true },
      { source: "/blog/zero-state-dashboard", destination: "/projects/byteboard-zero-state-dashboard", permanent: true },
      // Techqueria projects
      { source: "/blog/techquerias-job-board", destination: "/projects/techqueria-job-board", permanent: true },

      // ── Projects moved from /experience to /projects ─────
      { source: "/experience/latina-dev", destination: "/projects/latina-dev", permanent: true },
      { source: "/experience/apprenticeships-me", destination: "/projects/apprenticeships-me", permanent: true },
      { source: "/experience/tech-queens", destination: "/projects/tech-queens", permanent: true },
      { source: "/experience/jake-the-dog-key-hand", destination: "/projects/jake-the-dog-key-hand", permanent: true },
      { source: "/experience/meggs-design-hackathon-2016", destination: "/projects/meggs-design-hackathon-2016", permanent: true },
      { source: "/experience/ammalia-treehacks-2016", destination: "/projects/ammalia-treehacks-2016", permanent: true },
      { source: "/experience/salesforce-day-1-web-campaign", destination: "/projects/salesforce-day-1-web-campaign", permanent: true },

      // ── Experience/Education blog posts → detail pages ────
      {
        source: "/blog/slack-swe",
        destination: "/experience/slack-customer-acquisition",
        permanent: true,
      },
      {
        source: "/blog/accenture-liquid-studio-summer-2016",
        destination: "/experience/accenture-intern",
        permanent: true,
      },
      {
        source: "/blog/8020-software-consulting",
        destination: "/experience/8020-software-consulting",
        permanent: true,
      },
      {
        source: "/blog/cornell-tech",
        destination: "/education/cornell-tech",
        permanent: true,
      },
      {
        source: "/blog/hampton-university",
        destination: "/education/hampton-university",
        permanent: true,
      },
      {
        source: "/blog/jacobs-university-bremen-fall-2013",
        destination: "/education/jacobs-university-bremen",
        permanent: true,
      },
      {
        source: "/blog/hampton-university-summer-2011",
        destination: "/education/hampton-university-summer-2011",
        permanent: true,
      },
      {
        source: "/blog/hampton-university-summer-2014",
        destination: "/education/hampton-university-summer-2014",
        permanent: true,
      },
      {
        source: "/blog/old-dominion-university-summer-2014",
        destination: "/education/old-dominion-university-summer-2014",
        permanent: true,
      },
      {
        source: "/blog/tidewater-community-college-summer-2010",
        destination: "/education/tidewater-community-college-summer-2010",
        permanent: true,
      },
      {
        source: "/blog/tidewater-community-college-summer-2013",
        destination: "/education/tidewater-community-college-summer-2013",
        permanent: true,
      },

      // ── Skills pages (no /skills/ route exists) ──────────
      { source: "/skills/:slug", destination: "/about", permanent: true },

      // ── Missing category redirects ────────────────────────
      // "experience" was a Webflow-only category not in the new site
      { source: "/categories/experience", destination: "/about#experience", permanent: true },
      { source: "/categories/experience/:rest*", destination: "/about#experience", permanent: true },

      // ── Missing organization redirects ───────────────────
      { source: "/organizations/apprenticeships-me", destination: "/posts/apprenticeships-me", permanent: true },
      { source: "/organizations/onramp", destination: "/mentoring", permanent: true },
      // Old post-booking page; cal.com can only redirect there on a Team plan
      { source: "/mentoring/thank-you", destination: "/mentoring", permanent: true },
      // orgs that were on Webflow but have no page here
      { source: "/organizations/wellfound", destination: "/organizations", permanent: true },
      { source: "/organizations/chenmed", destination: "/organizations", permanent: true },
      { source: "/organizations/center-for-excellence-in-nonprofits", destination: "/organizations", permanent: true },
      { source: "/organizations/accelerated-growth", destination: "/organizations", permanent: true },
      { source: "/organizations/gobeyondresumes", destination: "/organizations", permanent: true },

      // ── Podcast (Tech Queens) route ──────────────────────
      { source: "/podcast/:slug", destination: "/posts/:slug", permanent: true },
      { source: "/podcast", destination: "/posts", permanent: true },

      // ── Old Webflow AI writing tool pages ────────────────
      { source: "/tone-voice", destination: "/", permanent: true },
      { source: "/slack-summary", destination: "/", permanent: true },
      // Webflow newsletter landing pages and site search
      { source: "/lp/newsletter-subscribed", destination: "/", permanent: true },
      { source: "/lp/newsletter-error", destination: "/", permanent: true },
      { source: "/search", destination: "/posts", permanent: true },
      { source: "/pr-description", destination: "/", permanent: true },
      { source: "/slack-message", destination: "/", permanent: true },
      { source: "/code-review", destination: "/", permanent: true },
      { source: "/slack-project-update", destination: "/", permanent: true },
      { source: "/slack-draft", destination: "/", permanent: true },

      // ── Dedup redirects: old slugs → canonical slugs ──────
      ...dedupRedirects,
    ];
  },
};

export default withSentryConfig(nextConfig, {
  org: "fvcproductions",
  project: "fvcproductions",
  // Suppresses source map upload logs during build
  silent: !process.env.CI,
  // Upload source maps to Sentry for readable stack traces in production
  widenClientFileUpload: true,
  // Only production deploys upload source maps. Previews, CI and local builds
  // skip it, which saves ~6s per Vercel preview build.
  sourcemaps: { disable: process.env.VERCEL_ENV !== "production" },
  // No build telemetry to Sentry: it added ~2s to every Vercel build
  telemetry: false,
  // Automatically tree-shake Sentry logger statements
  bundleSizeOptimizations: { excludeDebugStatements: true },
});
