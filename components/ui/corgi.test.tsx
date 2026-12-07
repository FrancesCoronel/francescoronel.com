import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Corgi } from "./corgi";

describe("Corgi", () => {
  it("is decorative by default", () => {
    const html = renderToStaticMarkup(<Corgi />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("corgi-leg");
  });

  it("can be labeled and walk", () => {
    const html = renderToStaticMarkup(<Corgi title="Luna" walking />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Luna"');
    expect(html).toContain("corgi-leg corgi-leg-a");
    expect(html).toContain("corgi-leg corgi-leg-b");
  });
});
