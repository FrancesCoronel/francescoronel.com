// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ConcordScene } from "./concord-scene";
import { scene, type Season, type Tone } from "./concord-sky";

function draw(tone: Tone, when: Season, sun = true) {
  const { container } = render(<ConcordScene view={scene(tone, when)} tone={tone} when={when} glow={{ x: 50, y: 30, sun }} />);
  return container;
}

const fill = (c: HTMLElement, color: string) => c.querySelectorAll(`[fill="${color}"]`).length;

afterEach(cleanup);

describe("ConcordScene", () => {
  it("lights the summit beacon and the stars after dark", () => {
    const night = draw("night", "summer", false);
    expect(fill(night, "#ffd36b")).toBe(1);
    expect(fill(night, "#ffffff")).toBeGreaterThan(5);
    expect(fill(draw("midday", "summer"), "#ffd36b")).toBe(0);
  });

  it("brings tule fog and clouds on winter mornings", () => {
    const morning = draw("morning", "winter");
    expect(morning.querySelector('[fill="url(#cs-fog)"]')).not.toBeNull();
    expect(morning.querySelectorAll("ellipse[opacity]").length).toBe(6);
    expect(draw("midday", "winter").querySelector('[fill="url(#cs-fog)"]')).toBeNull();
    expect(draw("night", "winter").querySelectorAll('ellipse[fill="#8792b5"]').length).toBe(4);
  });

  it("scatters poppies on spring days only", () => {
    expect(fill(draw("morning", "spring"), "#f7821b")).toBe(10);
    expect(fill(draw("night", "spring"), "#f7821b")).toBe(0);
  });

  it("flies birds in the morning and at golden hour", () => {
    expect(draw("golden", "fall").querySelector("path[stroke-linecap][fill=none]")).not.toBeNull();
    expect(draw("dusk", "fall").querySelector("path[stroke-linecap][fill=none]")).toBeNull();
  });

  it("turns some oaks orange in the fall daylight", () => {
    expect(fill(draw("midday", "fall"), "#a0521d")).toBe(2);
    expect(fill(draw("night", "fall"), "#a0521d")).toBe(0);
  });
});
