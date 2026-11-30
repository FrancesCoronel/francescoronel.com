import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return {
    ...actual,
    getOrganizationsByActivity: () => [
      { ...actual.getOrganizationsByActivity()[0], logo: "https://cdn.example.com/logo.png" },
    ],
  };
});

const { GET } = await import("./route");

describe("GET /organizations.json with a remote logo", () => {
  it("keeps an absolute logo URL as is", async () => {
    const { organizations } = await GET().json();
    expect(organizations[0].logo).toBe("https://cdn.example.com/logo.png");
  });
});
