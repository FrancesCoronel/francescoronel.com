// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { CopyCodeButton } from "./copy-code-button";

const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/analytics", () => ({ trackEvent: track }));

afterEach(() => {
  cleanup();
  track.mockClear();
  vi.useRealTimers();
});

function renderBlock() {
  return render(
    <div data-code-block>
      <CopyCodeButton language="cpp" />
      <pre>
        <code>{"int a;\n \n  int b;\n"}</code>
      </pre>
    </div>,
  );
}

describe("CopyCodeButton", () => {
  it("copies the block's code as written, minus the trailing newline and blank-line padding", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderBlock();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    });
    expect(writeText).toHaveBeenCalledWith("int a;\n\n  int b;");
    expect(screen.getByText("Copied")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Code copied");
    expect(track).toHaveBeenCalledWith("code_copy", { language: "cpp" });
  });

  it("goes back to Copy after two seconds", async () => {
    vi.useFakeTimers();
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    renderBlock();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Copy")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("stays quiet when the clipboard refuses", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error("no")) },
    });
    renderBlock();
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(screen.getByText("Copy")).toBeInTheDocument();
    expect(track).not.toHaveBeenCalled();
  });

  it("counts one copy while Copied shows, and says plaintext when there's no language", async () => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    render(
      <div data-code-block>
        <CopyCodeButton />
        <pre>
          <code>{"hi"}</code>
        </pre>
      </div>,
    );
    for (let i = 0; i < 2; i++) {
      await act(async () => {
        fireEvent.click(screen.getByRole("button"));
      });
    }
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("code_copy", { language: "plaintext" });
  });

  it("does nothing outside a code block or when the block has no code", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(
      <>
        <CopyCodeButton language="js" />
        <div data-code-block>
          <CopyCodeButton language="js" />
        </div>
      </>,
    );
    for (const button of screen.getAllByRole("button")) {
      await act(async () => {
        fireEvent.click(button);
      });
    }
    expect(writeText).not.toHaveBeenCalled();
  });
});
