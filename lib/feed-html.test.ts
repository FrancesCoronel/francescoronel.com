import { describe, expect, it } from "vitest";
import { renderFeedHtml } from "./feed-html";

const SITE = "https://francescoronel.com";
const POST = `${SITE}/posts/hello`;
const render = (mdx: string) => renderFeedHtml(mdx, SITE, POST);

describe("renderFeedHtml", () => {
  it("renders Markdown and GFM to HTML", async () => {
    const html = await render("## Hi\n\nSome **bold** text.\n\n| a | b |\n| - | - |\n| 1 | 2 |");
    expect(html).toContain("<h2>Hi</h2>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<table>");
  });

  it("makes site paths, anchors and protocol-relative URLs absolute", async () => {
    const html = await render(
      '![Cat](/images/cat.png)\n\n[Up](#top) [About](/about) [Ext](https://example.com) [Old](//example.org/x)\n\n<img src="/images/dog.png" srcSet="/images/dog.png 1x, /images/dog@2x.png 2x" />'
    );
    expect(html).toContain(`src="${SITE}/images/cat.png"`);
    expect(html).toContain(`href="${POST}#top"`);
    expect(html).toContain(`href="${SITE}/about"`);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('href="https://example.org/x"');
    expect(html).toContain(`src="${SITE}/images/dog.png"`);
    expect(html).toContain(`srcset="${SITE}/images/dog.png 1x, ${SITE}/images/dog@2x.png 2x"`);
  });

  it("turns lowercase JSX into HTML with React attribute names fixed", async () => {
    const html = await render('<div className="note"><p>Inside</p></div>\n\n<iframe src="https://www.youtube.com/embed/x" allowFullScreen></iframe>');
    expect(html).toContain('<div class="note">');
    expect(html).toContain("<p>Inside</p>");
    expect(html).toContain('<iframe src="https://www.youtube.com/embed/x" allowfullscreen></iframe>');
  });

  it("drops spread and expression attributes but keeps literal ones", async () => {
    const html = await render('<label htmlFor="x" {...props} style={{ color: "red" }} hidden>Name</label>');
    expect(html).toBe('<p><label for="x" hidden>Name</label></p>');
  });

  it("keeps the content of site components and links LinkedIn embeds", async () => {
    const html = await render(
      '<CardList label="insult">\n\n- One\n- Two\n\n</CardList>\n\n<LinkedInEmbed shareId="1" url="https://www.linkedin.com/posts/x" />\n\n<LinkedInEmbed shareId="2" />'
    );
    expect(html).toContain("<li>One</li>");
    expect(html).not.toContain("CardList");
    expect(html).toContain('<a href="https://www.linkedin.com/posts/x">View the post on LinkedIn</a>');
    expect(html).not.toMatch(/linkedinembed/i);
  });

  it("drops scripts, event handlers, javascript: links and MDX code", async () => {
    const html = await render(
      'import X from "y"\n\nexport const meta = {}\n\nHello {1 + 1}\n\n<script src="/x.js"></script>\n\n<a href="javascript:alert(1)" onClick={() => 1} onmouseover="x()">Click</a>'
    );
    expect(html).not.toMatch(/import|export|script|javascript:|onclick|onmouseover|\{/i);
    expect(html).toContain("Hello");
    expect(html).toContain("<a>Click</a>");
  });

  it("escapes a bare < the way the post page does", async () => {
    expect(await render("I <3 code and 1 < 2")).toBe("<p>I &#x3C;3 code and 1 &#x3C; 2</p>");
  });

  it("returns null when the MDX doesn't parse", async () => {
    expect(await render("<div>\n\nunclosed")).toBeNull();
  });
});
