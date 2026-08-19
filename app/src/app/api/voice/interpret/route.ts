import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const question = body.question;
    const spokenText = body.spokenText;

    if (!question || !spokenText) {
      return NextResponse.json(
        {
          success: false,
          error: "question and spokenText are required",
        },
        { status: 400 }
      );
    }

    const prompt = `
Extract the answer to this form question from the user's speech.

Question: ${question}

User speech: ${spokenText}

Return ONLY the answer that belongs in the form field.
Remove conversational words and unnecessary context.
Do not explain anything.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
    });

    const value = response.text?.trim();

    if (!value) {
      throw new Error("Gemini returned an empty response");
    }

    return NextResponse.json({
      success: true,
      value,
      originalSpeech: spokenText,
    });
  } catch (error) {
    console.error("GEMINI VOICE AI ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 500 }
    );
  }
}