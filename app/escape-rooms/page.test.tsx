import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import rooms from "@/content/escape-rooms.json";
import { formatRoomDate, getEscapeRoomStats, getEscapeRooms } from "@/lib/escape-rooms";
import EscapeRoomsPage, { metadata } from "./page";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/'/g, "&#x27;");

describe("app/escape-rooms/page", () => {
  it("exports metadata for the escape rooms page", () => {
    expect(metadata.title).toBe("Escape Rooms");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/escape-rooms");
  });

  it("renders a card for every room", () => {
    const html = renderToStaticMarkup(<EscapeRoomsPage />);
    for (const room of rooms) {
      expect(html).toContain(escapeHtml(room.name));
    }
  });

  it("stamps escaped and so-close rooms only", () => {
    const html = renderToStaticMarkup(<EscapeRoomsPage />);
    const escaped = rooms.filter((r) => r.result === "escaped").length;
    expect(html.match(/>Escaped</g)).toHaveLength(escaped);
    expect(html).toContain(">So close<");
  });

  it("keeps every room valid", () => {
    for (const room of rooms) {
      expect(room.date).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      expect(["escaped", "so-close", "unknown"]).toContain(room.result);
      expect(room.state).toMatch(/^[A-Z]{2}$/);
      expect(room.emoji).not.toBe("");
    }
    expect(JSON.stringify(rooms)).not.toContain("—");
  });
});

describe("lib/escape-rooms", () => {
  it("sorts newest first and formats dates", () => {
    const list = getEscapeRooms();
    expect(list[0].date >= list[list.length - 1].date).toBe(true);
    expect(formatRoomDate("2025-10")).toBe("Oct 2025");
  });

  it("counts escapes only among rooms with a known result", () => {
    const stats = getEscapeRoomStats([
      { name: "A", venue: "V", city: "C", state: "CA", date: "2020-01", result: "escaped", emoji: "🔐" },
      { name: "B", venue: "V", city: "C", state: "OH", date: "2018-05", result: "so-close", emoji: "🔐" },
      { name: "C", venue: "W", city: "C", state: "OH", date: "2021-05", result: "unknown", emoji: "🔐" },
    ]);
    expect(stats).toEqual({ rooms: 3, escaped: 1, known: 2, states: 2, venues: 2, firstYear: 2018 });
  });
});
