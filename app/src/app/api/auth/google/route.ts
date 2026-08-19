import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getGoogleAuthorizationUrl } from "@/lib/google/oauth";

export async function GET() {
  const state = crypto.randomBytes(32).toString("hex");

  const authorizationUrl = getGoogleAuthorizationUrl(state);

  const response = NextResponse.redirect(authorizationUrl);

  response.cookies.set("google_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
