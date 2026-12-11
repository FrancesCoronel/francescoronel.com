import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NotFound from "./not-found";

describe("NotFound page", () => {
  it("shows a 404 message with a link home", () => {
    const html = renderToStaticMarkup(<NotFound />);
    expect(html).toContain("<h1");
    expect(html).toMatch(/>\s*404\s*</);
    expect(html).toContain("Luna sniffed everywhere and couldn&#x27;t find this page.");
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>Go Home<\/a>/);
    // Luna's photo is decorative, so screen readers skip it.
    expect(html).toMatch(/<img [^>]*alt=""/);
    expect(html).toContain("luna-looking-up.webp");
  });
});
