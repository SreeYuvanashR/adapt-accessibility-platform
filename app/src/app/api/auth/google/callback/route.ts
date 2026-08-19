import { NextRequest, NextResponse } from "next/server";
import { createGoogleOAuthClient } from "@/lib/google/oauth";
import { SignJWT } from "jose";

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("Missing AUTH_SECRET");
  }

  return new TextEncoder().encode(secret);
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }

  if (!code || !state) {
    return NextResponse.json(
      { error: "Missing authorization code or state" },
      { status: 400 },
    );
  }

  const storedState = request.cookies.get("google_oauth_state")?.value;

  if (!storedState || storedState !== state) {
    return NextResponse.json(
      { error: "Invalid OAuth state" },
      { status: 403 },
    );
  }

  const oauthClient = createGoogleOAuthClient();
  const { tokens } = await oauthClient.getToken(code);

  if (!tokens.access_token) {
    return NextResponse.json(
      { error: "No access token returned" },
      { status: 401 },
    );
  }

  const sessionToken = await new SignJWT({
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());

  const response = NextResponse.redirect(
    new URL("/", request.url),
  );

  response.cookies.set("adapt_google_session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  response.cookies.delete("google_oauth_state");

  return response;
}
