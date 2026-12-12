// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BOOKING_PARAMS_SCRUB, BookingParamsScrub } from "./booking-params-scrub";

describe("BookingParamsScrub", () => {
  it("renders an inline script that removes the query string", () => {
    expect(renderToStaticMarkup(<BookingParamsScrub />)).toBe(`<script>${BOOKING_PARAMS_SCRUB}</script>`);
    expect(BOOKING_PARAMS_SCRUB).toContain("history.replaceState(history.state,'',location.pathname)");
    expect(BOOKING_PARAMS_SCRUB).not.toContain("email");
  });

  it("strips the query string when run", () => {
    history.replaceState(null, "", "/mentoring/thank-you?email=a%40b.c&phone=1");
    new Function(BOOKING_PARAMS_SCRUB)();
    expect(location.pathname + location.search).toBe("/mentoring/thank-you");
  });
});
