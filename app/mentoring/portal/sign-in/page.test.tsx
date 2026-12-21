import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createPortalToken, portalKey } from "@/lib/portal-auth";
import PortalSignInPage, { metadata } from "./page";

async function render(token?: string | string[]) {
  return renderToStaticMarkup(await PortalSignInPage({ searchParams: Promise.resolve({ token }) }));
}

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re-key");
  vi.stubEnv("MENTEE_PORTAL_SECRET", "x".repeat(32));
});

describe("app/mentoring/portal/sign-in/page", () => {
  it("exports noindex metadata", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("asks for a click before signing in with a valid link", async () => {
    const token = createPortalToken("ana@example.com", "link", portalKey()!);
    const html = await render(token);
    expect(html).toContain("ana@example.com");
    expect(html).toContain('action="/api/portal/session"');
    expect(html).toContain(`value="${token}"`);
  });

  it("offers a new link for missing, expired or session tokens", async () => {
    const session = createPortalToken("ana@example.com", "session", portalKey()!);
    for (const token of [undefined, "junk", session, ["a", "b"]]) {
      const html = await render(token);
      expect(html).toContain("That Link Didn");
      expect(html).toContain('href="/mentoring/portal"');
      expect(html).not.toContain("/api/portal/session");
    }
  });
});
