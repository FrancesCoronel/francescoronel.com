import { PORTAL_COOKIE, sessionCookieOptions } from "@/lib/portal-auth";
import { portalRedirect } from "../redirect";

/** Clears the mentee portal session cookie */
export async function POST(request: Request) {
  const response = portalRedirect(request, "signed-out");
  response.cookies.set(PORTAL_COOKIE, "", sessionCookieOptions(0));
  return response;
}
