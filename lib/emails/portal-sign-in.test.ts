import { describe, expect, it } from "vitest";
import { portalSignInEmail } from "./portal-sign-in";

const URL = "https://francescoronel.com/mentoring/portal/sign-in?token=abc.def";

describe("portalSignInEmail", () => {
  it("links the button and the fallback text to the sign-in URL", () => {
    const { subject, text, html } = portalSignInEmail(URL);
    expect(subject).toBe("Your sign-in link 🔑");
    expect(text).toContain(URL);
    expect(html.split(`href="${URL}"`)).toHaveLength(3);
    expect(html).toContain("Sign in</a>");
    expect(html + text).toContain("30 minutes");
  });

  it("escapes the URL before putting it in the HTML", () => {
    const { html } = portalSignInEmail(`https://x.test/?a=1&b="<i>"`);
    expect(html).toContain("https://x.test/?a=1&amp;b=&quot;&lt;i&gt;&quot;");
    expect(html).not.toContain("<i>");
  });

  it("has no em dashes and nothing about the newsletter", () => {
    const { text, html } = portalSignInEmail(URL);
    expect(html + text).not.toContain("—");
    expect(html + text).not.toMatch(/subscri/i);
  });
});
