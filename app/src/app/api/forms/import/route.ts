import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { extractFormId, getGoogleForm } from "@/lib/google/forms";

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("Missing AUTH_SECRET");
  }

  return new TextEncoder().encode(secret);
}

export async function POST(request: NextRequest) {
  try {
    const session = request.cookies.get("adapt_google_session")?.value;

    if (!session) {
      return NextResponse.json(
        { error: "Not authenticated with Google" },
        { status: 401 },
      );
    }

    const { payload } = await jwtVerify(
      session,
      getAuthSecret(),
    );

    const accessToken = payload.accessToken as string;
    const refreshToken =
      (payload.refreshToken as string | null) ?? null;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Invalid Google session" },
        { status: 401 },
      );
    }

    const body = await request.json();

    if (!body.url) {
      return NextResponse.json(
        { error: "Google Form URL is required" },
        { status: 400 },
      );
    }

    const formId = extractFormId(body.url);

    const form = await getGoogleForm(
      accessToken,
      refreshToken,
      formId,
    );

    return NextResponse.json({
      success: true,
      form,
    });
  } catch (error) {
    console.error("FORM_IMPORT_ERROR", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to import Google Form",
      },
      { status: 500 },
    );
  }
}
