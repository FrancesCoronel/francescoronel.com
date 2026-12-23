import React from "react";
import { inviteHref } from "@/lib/speaking";
import Link from "next/link";
import { NewsletterForm } from "@/components/ui/newsletter-form";
import { PupsPeek } from "@/components/ui/eggs/pups-peek";

const socialLinks: { label: string; href: string; rel?: string; icon: React.ReactNode }[] = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/francescoronel",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    label: "GitHub",
    href: "https://github.com/FrancesCoronel",
    rel: "me",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
      </svg>
    ),
  },
  {
    label: "YouTube",
    href: "https://www.youtube.com/c/FrancesVCoronel",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    label: "Reddit",
    href: "https://reddit.com/user/fvcproductions",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
      </svg>
    ),
  },
  {
    label: "Discord",
    href: "https://discord.com/users/151169028696571904",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z" />
      </svg>
    ),
  },
  {
    label: "Product Hunt",
    href: "https://www.producthunt.com/@francescoronel",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M13.604 8.4h-3.405V12h3.405c.995 0 1.801-.806 1.801-1.8 0-.993-.806-1.8-1.801-1.8zM12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zm1.604 14.4h-3.405V18H7.801V6h5.804c2.319 0 4.2 1.88 4.2 4.2 0 2.321-1.881 4.2-4.201 4.2z" />
      </svg>
    ),
  },
  {
    label: "Bluesky",
    href: "https://bsky.app/profile/francescoronel.bsky.social",
    rel: "me",
    icon: (
      <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 568 501">
        <path d="M123.121 33.664C188.241 82.553 258.281 181.68 284 234.873c25.719-53.192 95.759-152.32 160.879-201.209C491.866-1.611 568-28.906 568 57.947c0 17.346-9.945 145.713-15.778 166.555-20.275 72.453-94.155 90.933-159.875 79.748C507.222 323.8 536.444 388.56 473.333 453.32c-119.86 122.992-172.272-30.859-185.702-70.281-2.462-7.227-3.614-10.608-3.631-7.733-.017-2.875-1.169.506-3.631 7.733-13.43 39.422-65.842 193.273-185.702 70.281-63.111-64.76-33.889-129.52 80.654-149.07-65.72 11.185-139.6-7.295-159.875-79.748C9.945 203.66 0 75.293 0 57.947 0-28.906 76.134-1.611 123.121 33.664Z" />
      </svg>
    ),
  },
];

const footerNav = [
  {
    heading: "Pages",
    links: [
      { href: "/essays", label: "Essays" },
      { href: "/speaking", label: "Speaking" },
      { href: inviteHref("footer"), label: "Invite Me" },
      { href: "/work", label: "Work" },
      { href: "/about", label: "About" },
      { href: "/posts", label: "All Posts" },
      { href: "/mentoring", label: "Work With Me" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    heading: "More",
    links: [
      { href: "/categories", label: "Categories" },
      { href: "/design-system", label: "Design System" },
      { href: "/escape-rooms", label: "Escape Rooms" },
      { href: "/giving", label: "Giving" },
      { href: "/organizations", label: "Organizations" },
      { href: "/tags", label: "Tags" },
      { href: "/testimonials", label: "Testimonials" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { href: "/for-llms", label: "For LLMs" },
      { href: "/ideas", label: "Ideas" },
      { href: "/now", label: "Now" },
      { href: "/feed", label: "RSS Feed" },
      { href: "/sitemap.xml", label: "Sitemap" },
      { href: "/uses", label: "What I Use" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-horchata-200 bg-horchata-100 dark:border-navy-800 dark:bg-navy-950">
      <div className="mx-auto max-w-[var(--container-max)] px-6 pt-12 pb-8 sm:pt-16 lg:pt-20">

        {/* Top: brand (left) + nav columns (right, compact) */}
        <div className="lg:grid lg:grid-cols-[1fr_auto] lg:gap-16">
          <div>
            <Link
              href="/"
              className="text-lg font-bold text-navy-900 transition-colors hover:text-navy-700 dark:text-white dark:hover:text-white/80"
            >
              Hi, I&apos;m Frances! 👋🏽
            </Link>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-navy-600 dark:text-white/70">
              Senior Software Engineer on Slack’s Agentic SDLC team. I help engineers and everyone else build with AI agents. 🚀
            </p>
          </div>

          {/* Nav: stacks on mobile, 3 cols at sm, individual grid items at lg */}
          <nav
            aria-label="Footer navigation"
            className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3 lg:mt-0"
          >
            {footerNav.map((group) => (
              <div key={group.heading}>
                <h2 className="text-xs font-bold uppercase tracking-widest text-horchata-700 dark:text-horchata-500">
                  {group.heading}
                </h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-navy-600 transition-colors hover:text-navy-900 dark:text-white/70 dark:hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Newsletter — full-width section with label+description left, form right.
            Hidden on pages that already show the big newsletter section (#newsletter),
            so a page never asks for an email twice. */}
        <div className="[body:has(#newsletter)_&]:hidden mt-12 border-t border-horchata-200 pt-8 dark:border-navy-700 sm:mt-16 lg:mt-20 lg:flex lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-navy-900 dark:text-horchata-100">
              Subscribe to my newsletter
            </h2>
            <p className="mt-1 text-sm text-navy-600 dark:text-white/60">
              Notes on building with AI agents, plus new essays and talks. No spam.
            </p>
          </div>
          <div className="mt-4 lg:mt-0">
            <NewsletterForm variant="footer" />
          </div>
        </div>

        {/* Bottom: copyright left, social icons right */}
        <div className="mt-8 border-t border-horchata-200 pt-6 dark:border-navy-700 md:flex md:items-center md:justify-between">
          <p className="text-xs text-navy-600 dark:text-white/60 md:order-1">
            &copy; {new Date().getFullYear()}{" "}
            <Link href="/" className="transition-colors hover:text-navy-600 dark:hover:text-white/70">
              Frances Coronel
            </Link>
            . All rights reserved.{" "}
            <PupsPeek />
          </p>
          {/* Each icon sits in a 44px tap target (Apple's minimum). The negative
              margins keep the icons where they were, lined up with the copyright
              text. Below 360px the targets narrow to 40px so all seven fit on one row. */}
          <div className="-mx-3 mt-3 -mb-3 flex flex-wrap items-center max-[359px]:-mx-2.5 md:order-2 md:-mt-3">
            {socialLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel={link.rel ? `${link.rel} noopener noreferrer` : "noopener noreferrer"}
                className="flex h-11 w-11 items-center justify-center text-navy-600 transition-colors hover:text-horchata-700 max-[359px]:w-10 dark:text-white/60 dark:hover:text-horchata-400"
                aria-label={link.label}
              >
                {link.icon}
              </a>
            ))}
          </div>
        </div>

      </div>
    </footer>
  );
}
