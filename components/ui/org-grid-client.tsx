"use client";

import Link from "next/link";
import { OrgLogo } from "@/components/ui/org-logo";

interface OrgSummary {
  name: string;
  slug: string;
  logo: string;
  url?: string;
  totalRefs: number;
}

export function OrgGridClient({ organizations }: { organizations: OrgSummary[] }) {
  return (
    <>
      <p className="mt-6 text-sm text-navy-600 dark:text-horchata-400">
        {organizations.length} organization{organizations.length !== 1 ? "s" : ""}
      </p>

      {organizations.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {organizations.map((org) => (
            <Link
              key={org.slug}
              href={`/organizations/${org.slug}`}
              className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-horchata-200 bg-horchata-50 p-6 text-center transition-shadow shadow-card hover:shadow-card-hover dark:border-navy-700 dark:bg-navy-900"
            >
              <OrgLogo
                src={org.logo}
                orgUrl={org.url}
                name={org.name}
                size={64}
                className="h-16 w-16 rounded-xl object-contain"
                avatarClassName="h-16 w-16 text-xl"
                decorative
              />
              <p className="text-sm font-medium text-navy-900 dark:text-horchata-100">
                {org.name}
              </p>
              {org.totalRefs > 0 && (
                <p className="text-xs text-navy-600 dark:text-horchata-500">
                  {org.totalRefs} reference{org.totalRefs !== 1 ? "s" : ""}
                </p>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-12 text-center">
          <p className="text-lg text-navy-600 dark:text-horchata-400">
            No organizations found.
          </p>
        </div>
      )}
    </>
  );
}
