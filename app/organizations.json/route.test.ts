import { describe, expect, it } from "vitest";
import { getOrganizations } from "@/lib/content";
import { GET } from "./route";

describe("GET /organizations.json", () => {
  it("returns every organization with absolute links and reference counts", async () => {
    const res = GET();
    expect(res.headers.get("Cache-Control")).toBe("s-maxage=3600, stale-while-revalidate");

    const data = await res.json();
    expect(data.count).toBe(getOrganizations().length);
    expect(data.organizations).toHaveLength(getOrganizations().length);

    const slack = data.organizations.find((o: { slug: string }) => o.slug === "slack");
    expect(slack).toMatchObject({
      name: "Slack",
      type: "employer",
      website: "https://slack.com",
      logo: "https://francescoronel.com/images/organizations/slack.png",
      page: "https://francescoronel.com/organizations/slack",
    });
    expect(slack.counts.posts).toBeGreaterThan(0);
    expect(slack.counts.experience).toBeGreaterThan(0);
  });

  it("lists the most active organizations first and uses null for missing links", async () => {
    const { organizations } = await GET().json();
    expect(organizations[0].counts.posts).toBeGreaterThanOrEqual(organizations.at(-1).counts.posts);
    const noSite = organizations.find((o: { website: string | null }) => o.website === null);
    expect(noSite).toBeDefined();
  });
});
