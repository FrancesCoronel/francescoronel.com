// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { EggClose } from "./egg-close";
import { EXIT_MS, useEggDismiss } from "./use-egg-dismiss";

function Egg({ armed = true }: { armed?: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close, stay } = useEggDismiss({
    open,
    onClose: () => setOpen(false),
    hideAfterMs: 1000,
    armed,
    trigger: button,
  });
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => {
          stay();
          setOpen(true);
        }}
      >
        Open
      </button>
      <p>Somewhere else</p>
      {open && (
        <div data-testid="egg" data-leaving={leaving} data-egg-popup="" onClick={close}>
          Card
          <EggClose label="Close the egg" close={close} />
        </div>
      )}
    </>
  );
}

const egg = () => screen.queryByTestId("egg");
const open = () => fireEvent.click(screen.getByRole("button", { name: "Open" }));
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useEggDismiss", () => {
  it("hides by itself, playing the exit animation first", () => {
    render(<Egg />);
    open();
    wait(1000);
    expect(egg()).toHaveAttribute("data-leaving", "true");
    wait(EXIT_MS);
    expect(egg()).toBeNull();
  });

  it("closes on Escape", () => {
    render(<Egg />);
    open();
    fireEvent.keyDown(window, { key: "Escape" });
    wait(EXIT_MS);
    expect(egg()).toBeNull();
  });

  it("closes on a tap anywhere else, but not on its own trigger", () => {
    render(<Egg />);
    open();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Open" }));
    wait(EXIT_MS);
    expect(egg()).toHaveAttribute("data-leaving", "false");
    fireEvent.pointerDown(screen.getByText("Somewhere else"));
    wait(EXIT_MS);
    expect(egg()).toBeNull();
    open();
    fireEvent.pointerDown(window);
    wait(EXIT_MS);
    expect(egg()).toBeNull();
  });

  it("closes from its ✕ or a tap on the card itself", () => {
    render(<Egg />);
    open();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Close the egg" }));
    expect(egg()).toHaveAttribute("data-leaving", "false");
    fireEvent.click(screen.getByRole("button", { name: "Close the egg" }));
    wait(EXIT_MS);
    expect(egg()).toBeNull();
    open();
    fireEvent.click(egg()!);
    wait(EXIT_MS);
    expect(egg()).toBeNull();
  });

  it("comes back if its trigger is pressed while it is leaving, with a fresh timer", () => {
    render(<Egg />);
    open();
    wait(1000);
    expect(egg()).toHaveAttribute("data-leaving", "true");
    open();
    wait(EXIT_MS);
    expect(egg()).toHaveAttribute("data-leaving", "false");
    wait(1000 - EXIT_MS);
    expect(egg()).toHaveAttribute("data-leaving", "true");
  });

  it("holds the timer until it is armed", () => {
    const { rerender } = render(<Egg armed={false} />);
    open();
    wait(5000);
    expect(egg()).toHaveAttribute("data-leaving", "false");
    rerender(<Egg armed />);
    wait(1000 + EXIT_MS);
    expect(egg()).toBeNull();
  });
});
