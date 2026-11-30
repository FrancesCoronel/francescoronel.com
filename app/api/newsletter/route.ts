import { NextResponse } from "next/server";
import { newsletterConfirmEmail } from "@/lib/emails/newsletter-confirm";
import { confirmTokenKey, createConfirmToken } from "@/lib/newsletter-token";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

// Max 3 signups per IP per 60 seconds
const isRateLimited = createRateLimiter({ limit: 3, windowMs: 60_000 });

export async function POST(request: Request) {
  if (isRateLimited(clientIp(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }
  const body = await request.json();
  const email = typeof body?.email === "string" ? body.email.trim() : "";

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM;
  const key = confirmTokenKey();
  if (!apiKey || !from || !key) {
    return NextResponse.json({ error: "Newsletter not configured" }, { status: 500 });
  }

  // Double opt-in: nothing is stored yet. The link in this email opens
  // /newsletter/confirmed, where a click on "Yes, subscribe me" POSTs the token
  // to app/api/newsletter/confirm/route.ts, which creates the contact. Opening
  // the link alone changes nothing, so mail scanners that prefetch it can't
  // subscribe anyone. The link uses this request's origin so preview
  // deployments confirm against themselves.
  const confirmUrl = new URL("/newsletter/confirmed", new URL(request.url).origin);
  confirmUrl.searchParams.set("token", createConfirmToken(email, key));

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      ...newsletterConfirmEmail(confirmUrl.toString()),
    }),
  });

  if (res.ok) {
    return NextResponse.json({ success: true, pending: true });
  }

  const data = await res.json().catch(() => ({}));
  return NextResponse.json(
    { error: data?.message || "Failed to subscribe" },
    { status: res.status }
  );
}
