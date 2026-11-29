import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import OrganizationsPage, { metadata } from "./page";

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return {
    ...actual,
    getOrganizations: () => [
      ...actual.getOrganizations(),
      { name: "Unreferenced Org", slug: "unreferenced-org", logo: "", url: "", type: "community" as const, description: "" },
    ],
  };
});

describe("app/organizations/page", () => {
  it("exports metadata for the organizations index", () => {
    expect(metadata.title).toBe("Organizations");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/organizations");
  });

  it("lists organizations with references and hides ones without any", () => {
    const html = renderToStaticMarkup(<OrganizationsPage />);
    expect(html).toContain("Organizations 🏢");
    // Slack has posts, experience, testimonials and projects
    expect(html).toContain('href="/organizations/slack"');
    // Cornell Tech is matched via education and projects
    expect(html).toContain('href="/organizations/cornell-tech"');
    // An org with no associated content at all is hidden
    expect(html).not.toContain('href="/organizations/unreferenced-org"');
  });

  it("orders organizations by total references, most first", () => {
    const html = renderToStaticMarkup(<OrganizationsPage />);
    expect(html.indexOf('href="/organizations/slack"')).toBeLessThan(
      html.indexOf('href="/organizations/cornell-tech"'),
    );
  });
});
