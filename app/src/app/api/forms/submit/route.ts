import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { formId, answers } = body;

    if (!formId || !answers) {
      return NextResponse.json(
        {
          success: false,
          error: "formId and answers are required",
        },
        { status: 400 }
      );
    }

    const appsScriptUrl = process.env.GOOGLE_FORMS_SUBMIT_URL;

    if (!appsScriptUrl) {
      return NextResponse.json(
        {
          success: false,
          error: "GOOGLE_FORMS_SUBMIT_URL is not configured",
        },
        { status: 500 }
      );
    }

    /*
     * The frontend sends answers as:
     *
     * [
     *   {
     *     questionId: "...",
     *     question: "...",
     *     answer: "..."
     *   }
     * ]
     *
     * Apps Script expects:
     *
     * {
     *   "questionId": "answer"
     * }
     *
     * Convert the array into the format Apps Script expects.
     */

    const normalizedAnswers: Record<string, string> = {};

    if (Array.isArray(answers)) {
      for (const item of answers) {
        if (item?.questionId) {
          normalizedAnswers[String(item.questionId)] =
            String(item.answer ?? "");
        }

        // Also keep title-based lookup available.
        if (item?.question) {
          normalizedAnswers[item.question] =
            String(item.answer ?? "");
        }
      }
    } else if (typeof answers === "object") {
      Object.assign(normalizedAnswers, answers);
    }

    console.log("Submitting form:", formId);
    console.log("Normalized answers:", normalizedAnswers);

    const response = await fetch(appsScriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        formId,
        answers: normalizedAnswers,
      }),
      redirect: "follow",
    });

    const rawResponse = await response.text();

    console.log("Apps Script status:", response.status);
    console.log("Apps Script response:", rawResponse);

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: `Google Forms submission failed (${response.status})`,
          details: rawResponse.slice(0, 500),
        },
        { status: 500 }
      );
    }

    let result: unknown;

    try {
      result = JSON.parse(rawResponse);
    } catch {
      result = {
        message: "Submission request completed",
        raw: rawResponse.slice(0, 500),
      };
    }

    return NextResponse.json({
      success: true,
      result,
    });

  } catch (error) {
    console.error("Form submission error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}