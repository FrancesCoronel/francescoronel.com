"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SearchModal } from "@/components/ui/search-modal";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import icon from "@/app/icon.png";

const navLinks = [
  { href: "/posts", label: "Writing", match: ["/posts", "/essays"] },
  { href: "/speaking", label: "Speaking" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
];

function isLinkActive(pathname: string, link: { href: string; match?: string[] }) {
  if (pathname === link.href) return true;
  return (link.match ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function Nav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-horchata-200/60 bg-horchata-50/90 shadow-sm backdrop-blur-lg dark:border-navy-700/60 dark:bg-navy-900/90 dark:shadow-md dark:shadow-black/40">
      <nav className="mx-auto flex max-w-[var(--container-max)] items-center justify-between px-6 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-bold tracking-tight text-navy-900 transition-colors hover:text-horchata-700 dark:text-horchata-100 dark:hover:text-horchata-400 sm:text-base md:text-lg"
        >
          <Image
            src={icon}
            alt=""
            width={32}
            height={32}
            className="h-8 w-8"
            aria-hidden="true"
          />
          Frances Coronel
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 lg:flex">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive = isLinkActive(pathname, link);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-horchata-200 text-navy-900 dark:bg-navy-700 dark:text-horchata-100"
                        : "text-navy-600 hover:bg-horchata-100 hover:text-navy-900 dark:text-white/70 dark:hover:bg-navy-800 dark:hover:text-horchata-100"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Search + Theme + CTA */}
          <div className="ml-3 flex items-center gap-2 border-l border-horchata-200 pl-3 dark:border-navy-700">
            <SearchModal />
            <ThemeToggle />
            <Link
              href="/mentoring"
              className="whitespace-nowrap rounded-full bg-horchata-700 px-4 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-horchata-800 hover:shadow-md dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover"
            >
              Work With Me
            </Link>
          </div>
        </div>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="lg:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <svg
            className="h-6 w-6 text-navy-900 dark:text-horchata-100"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            {mobileOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-horchata-200 bg-horchata-50 px-6 py-4 dark:border-navy-700 dark:bg-navy-900 lg:hidden">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = isLinkActive(pathname, link);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`block rounded-lg px-3 py-2 text-base font-medium ${
                      isActive
                        ? "bg-horchata-200 text-navy-900 dark:bg-navy-700 dark:text-horchata-100"
                        : "text-navy-700 hover:bg-horchata-100 dark:text-horchata-200 dark:hover:bg-navy-800"
                    }`}
                    onClick={() => setMobileOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 border-t border-horchata-200 pt-4 dark:border-navy-700">
            <div className="mb-3 flex items-center gap-2">
              <SearchModal />
              <ThemeToggle />
            </div>
            <Link
              href="/mentoring"
              className="block rounded-full bg-horchata-700 py-2 text-center text-sm font-medium text-white shadow-sm transition-all hover:bg-horchata-800 hover:shadow-md dark:bg-brand-fill dark:text-on-brand dark:hover:bg-brand-fill-hover"
              onClick={() => setMobileOpen(false)}
            >
              Work With Me
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
