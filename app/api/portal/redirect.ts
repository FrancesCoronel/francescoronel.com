import { NextResponse } from "next/server";

export type PortalStatus = "sent" | "invalid" | "error" | "signed-out" | "limited";

/** 303 back to the portal page (so the browser follows with a GET), with a status message */
export function portalRedirect(request: Request, status: PortalStatus) {
  const url = new URL("/mentoring/portal", new URL(request.url).origin);
  url.searchParams.set("status", status);
  return NextResponse.redirect(url, 303);
}
