import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { portalKey, verifyPortalToken } from "@/lib/portal-auth";
import { PageHeader } from "@/components/ui/page-header";
import { Button, ButtonLink } from "@/components/ui/button";

// Where the emailed sign-in link lands. It asks for a click: the "Sign in"
// form POSTs the token to app/api/portal/session, so mail scanners that
// prefetch the link can't use it up or sign anyone in.
export const metadata: Metadata = buildMetadata({
  title: "Sign In",
  description: "Sign in to see your mentoring calls with Frances Coronel.",
  path: "/mentoring/portal/sign-in",
  robots: { index: false, follow: false },
});

export default async function PortalSignInPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const key = portalKey();
  const email = key && typeof token === "string" ? verifyPortalToken(token, "link", key) : null;

  return (
    <div data-pagefind-ignore="all">
      <PageHeader
        label="Mentoring"
        heading={email ? "Welcome Back 👋🏽" : "That Link Didn't Work 🔗"}
        description={
          email
            ? "Press the button to see your mentoring calls."
            : "This sign-in link is invalid or more than 30 minutes old. Ask for a new one and use the newest email."
        }
        aside={
          <Image
            src={email ? "/images/assets/memoji-wave.png" : "/images/assets/memoji-thinking.png"}
            alt={email ? "Frances memoji waving" : "Frances memoji thinking"}
            width={420}
            height={420}
            className="h-auto w-[160px] object-contain drop-shadow-lg sm:w-[200px] md:w-[260px]"
            priority
            fetchPriority="high"
          />
        }
      >
        {email ? (
          <>
            <p className="mt-4 text-base text-ink-muted">
              Signing in as <strong className="break-all font-bold text-ink">{email}</strong>
            </p>
            <form action="/api/portal/session" method="post" className="mt-8">
              <input type="hidden" name="token" value={token as string} />
              <Button type="submit" size="lg">
                Sign in <span aria-hidden="true">&rarr;</span>
              </Button>
            </form>
          </>
        ) : (
          <div className="mt-8 flex flex-wrap gap-4">
            <ButtonLink href="/mentoring/portal" size="lg">
              Get a new link <span aria-hidden="true">&rarr;</span>
            </ButtonLink>
            <Link
              href="/mentoring"
              className="self-center font-medium text-horchata-600 underline hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300"
            >
              Coaching calls
            </Link>
          </div>
        )}
      </PageHeader>
    </div>
  );
}
