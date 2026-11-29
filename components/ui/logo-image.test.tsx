// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LogoImage } from "./logo-image";

afterEach(cleanup);

describe("LogoImage", () => {
  it("renders one image when the logo has no dark variant", () => {
    const { container } = render(
      <LogoImage src="/images/organizations/slack.png" alt="Slack" width={64} height={64} />,
    );
    expect(container.querySelectorAll("img")).toHaveLength(1);
  });

  it("swaps in the dark variant in dark mode", () => {
    const { container } = render(
      <LogoImage src="/images/organizations/github.png" alt="GitHub" width={64} height={64} className="h-16" />,
    );
    const [light, dark] = Array.from(container.querySelectorAll("img"));
    expect(light.className).toBe("h-16 dark:hidden");
    expect(dark.className).toBe("h-16 hidden dark:inline-block");
    expect(dark.getAttribute("src")).toContain("github-dark.png");
  });

  it("passes a static import through without a dark variant", () => {
    const { container } = render(
      <LogoImage src={{ src: "/images/organizations/github.png", width: 64, height: 64 }} alt="GitHub" />,
    );
    expect(container.querySelectorAll("img")).toHaveLength(1);
  });
});
