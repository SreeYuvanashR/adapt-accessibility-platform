import { google } from "googleapis";
import { createGoogleOAuthClient } from "./oauth";

export function extractFormId(input: string): string {
  const value = input.trim();

  const match = value.match(
    /\/forms\/d\/(?:e\/)?([a-zA-Z0-9_-]+)/
  );

  if (match) {
    return match[1];
  }

  if (/^[a-zA-Z0-9_-]+$/.test(value)) {
    return value;
  }

  throw new Error("Invalid Google Form URL or form ID");
}


export type AdaptQuestion = {
  id: string;
  title: string;
  description?: string;
  required: boolean;
  type:
    | "text"
    | "choice"
    | "checkbox"
    | "dropdown"
    | "date"
    | "time"
    | "scale";
  options?: string[];
};

export type AdaptForm = {
  formId: string;
  title: string;
  description?: string;
  questions: AdaptQuestion[];
};

export async function getGoogleForm(
  accessToken: string,
  refreshToken: string | null,
  formId: string
): Promise<AdaptForm> {
  const auth = createGoogleOAuthClient();

  auth.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken ?? undefined,
  });

  const forms = google.forms({
    version: "v1",
    auth,
  });

  const response = await forms.forms.get({
    formId,
  });

  const form = response.data;

  const questions: AdaptQuestion[] = [];

  for (const item of form.items ?? []) {
    if (!item.questionItem?.question) continue;

    const question = item.questionItem.question;

    let type: AdaptQuestion["type"] = "text";
    let options: string[] | undefined;

    if (question.choiceQuestion) {
      const choiceType = question.choiceQuestion.type;

      if (choiceType === "CHECKBOX") {
        type = "checkbox";
      } else if (choiceType === "DROP_DOWN") {
        type = "dropdown";
      } else {
        type = "choice";
      }

      options = (question.choiceQuestion.options ?? [])
        .map((option) => option.value)
        .filter((value): value is string => Boolean(value));
    } else if (question.dateQuestion) {
      type = "date";
    } else if (question.timeQuestion) {
      type = "time";
    } else if (question.scaleQuestion) {
      type = "scale";
    } else if (question.textQuestion) {
      type = "text";
    }

    questions.push({
      id: question.questionId ?? item.itemId ?? crypto.randomUUID(),
      title: item.title ?? "",
      description: item.description ?? undefined,
      required: question.required ?? false,
      type,
      options,
    });
  }

  return {
    formId,
    title: form.info?.title ?? "Untitled Form",
    description: form.info?.description ?? undefined,
    questions,
  };
}
