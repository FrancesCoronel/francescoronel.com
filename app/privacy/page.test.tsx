import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PrivacyPage, { metadata } from "./page";

describe("app/privacy/page", () => {
  it("exports metadata for the privacy page", () => {
    expect(metadata.title).toBe("Privacy");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/privacy");
  });

  it("covers every place data goes, including Google's Limited Use statement", () => {
    const html = renderToStaticMarkup(<PrivacyPage />);
    for (const heading of ["Visiting the site", "Newsletter", "Contact and invite forms", "Mentoring and the mentee portal", "Google data"]) {
      expect(html).toContain(heading);
    }
    expect(html).toContain("Limited Use");
    expect(html).toContain('href="https://developers.google.com/terms/api-services-user-data-policy"');
    expect(html).toContain('href="/contact"');
    expect(html).not.toContain("\u2014");
  });
});
