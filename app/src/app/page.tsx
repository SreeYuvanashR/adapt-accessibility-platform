"use client";

import { useState } from "react";
import { listen, speak } from "@/lib/voice/speech";

type Question = {
  id: string;
  title: string;
  description?: string;
  required?: boolean;
  type:
    | "text"
    | "choice"
    | "checkbox"
    | "dropdown"
    | "scale"
    | "date"
    | "time";
  options?: string[];
};

type Answer = {
  questionId: string;
  question: string;
  answer: string;
};

export default function Home() {
  const [url, setUrl] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [formTitle, setFormTitle] = useState("");
  const [formId, setFormId] = useState("");

  const [current, setCurrent] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);

  const [confirmed, setConfirmed] = useState(false);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showReview, setShowReview] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function importForm() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/forms/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to import form");
      }

      setQuestions(data.form.questions || []);
      setFormTitle(data.form.title || "Accessible Form");
      setFormId(data.form.formId || "");

      setCurrent(0);
      setAnswer("");
      setAnswers([]);
      setConfirmed(false);

      speak(
        `Form imported successfully. ${data.form.questions?.length || 0} questions found.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to import form"
      );
    } finally {
      setLoading(false);
    }
  }

  function readQuestion() {
    if (!question) return;

    speak(
      `${question.title}. ${
        question.required ? "This question is required." : ""
      }`
    );
  }

  async function voiceAnswer() {
  try {
    setListening(true);
    setError("");

    speak("Listening. Please answer naturally.");

    const spokenText = await listen();

    const response = await fetch("/api/voice/interpret", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question: question.title,
        spokenText,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "AI interpretation failed");
    }

    const extractedValue = data.value;

    setAnswer(extractedValue);

    speak(
      `I understood your answer as ${extractedValue}. Is that correct?`
    );
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Could not process your answer."
    );
  } finally {
    setListening(false);
  }
}

  function saveConfirmedAnswer() {
    if (!answer.trim() || !question) return;

    const newAnswer: Answer = {
      questionId: question.id,
      question: question.title,
      answer,
    };

    setAnswers((previous) => {
      const filtered = previous.filter(
        (item) => item.questionId !== question.id
      );

      return [...filtered, newAnswer];
    });

    setConfirmed(true);

    speak(
      `Answer confirmed. ${
        current < questions.length - 1
          ? "Moving to the next question."
          : "All questions are complete."
      }`
    );
  }

  function changeAnswer() {
    setConfirmed(false);
    setAnswer("");

    speak("Okay. Please provide your answer again.");
  }

  function nextQuestion() {
    if (current < questions.length - 1) {
      setCurrent((value) => value + 1);
      setAnswer("");
      setConfirmed(false);

      setTimeout(() => {
        speak(
          `Question ${current + 2}. ${questions[current + 1].title}`
        );
      }, 200);
    } else {
      setShowReview(true);
      speak("All questions are complete. Please review your answers.");
    }
  }

  async function submitForm() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/forms/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          formId,
          answers,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Submission failed");
      }

      setSubmitted(true);

      speak("Your form has been submitted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Submission failed"
      );
    } finally {
      setLoading(false);
    }
  }

  const question = questions[current];

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">

        <header className="mb-10">
          <div className="mb-2 text-sm font-bold tracking-[0.35em] text-cyan-400">
            ADAPT
          </div>

          <h1 className="text-4xl font-bold">
            Technology that adapts to you.
          </h1>

          <p className="mt-3 max-w-2xl text-lg text-slate-400">
            Transforming conventional digital forms into
            accessible, voice-first experiences.
          </p>
        </header>

        {/* IMPORT SCREEN */}

        {questions.length === 0 && !showReview && (
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

            <div className="mb-8">
              <div className="mb-2 text-sm font-semibold text-cyan-400">
                STEP 01
              </div>

              <h2 className="text-3xl font-bold">
                Import any Google Form
              </h2>

              <p className="mt-3 text-slate-400">
                ADAPT understands the existing form and
                transforms it into an accessible interaction.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">

              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste Google Form URL"
                className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-5 py-4 outline-none focus:border-cyan-400"
              />

              <button
                onClick={importForm}
                disabled={loading || !url}
                className="rounded-xl bg-cyan-400 px-7 py-4 font-bold text-slate-950 disabled:opacity-40"
              >
                {loading ? "IMPORTING..." : "IMPORT FORM"}
              </button>

            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
                {error}
              </div>
            )}

          </section>
        )}

        {/* FORM SCREEN */}

        {question && !showReview && !submitted && (
          <section>

            <div className="mb-6 flex items-center justify-between">

              <div>
                <p className="text-sm font-semibold text-cyan-400">
                  ADAPTED FORM
                </p>

                <h2 className="mt-1 text-2xl font-bold">
                  {formTitle}
                </h2>
              </div>

              <div className="rounded-full border border-slate-700 px-4 py-2 text-sm text-slate-400">
                {current + 1} / {questions.length}
              </div>

            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

              <div className="mb-8">

                <div className="mb-4 text-sm font-semibold text-slate-500">
                  QUESTION {current + 1}
                </div>

                <h3 className="text-3xl font-bold leading-tight">
                  {question.title}
                </h3>

                {question.description && (
                  <p className="mt-3 text-slate-400">
                    {question.description}
                  </p>
                )}

                {question.required && (
                  <p className="mt-3 text-sm text-amber-400">
                    Required
                  </p>
                )}

              </div>

              {/* VOICE CONTROLS */}

              <div className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2">

                <button
                  onClick={readQuestion}
                  className="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 px-5 py-4 font-semibold text-cyan-300"
                >
                  🔊 Read Question
                </button>

                <button
                  onClick={voiceAnswer}
                  disabled={listening || confirmed}
                  className="rounded-2xl bg-cyan-400 px-5 py-4 font-bold text-slate-950 disabled:opacity-40"
                >
                  {listening
                    ? "🎙️ LISTENING..."
                    : "🎙️ SPEAK ANSWER"}
                </button>

              </div>

              {/* INPUTS */}

              {question.type === "text" && (
                <input
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={confirmed}
                  placeholder="Type or speak your answer"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-6 py-5 text-xl outline-none focus:border-cyan-400 disabled:opacity-60"
                />
              )}

              {(question.type === "choice" ||
                question.type === "dropdown") && (
                <div className="grid gap-3">

                  {question.options?.map((option) => (
                    <button
                      key={option}
                      disabled={confirmed}
                      onClick={() => setAnswer(option)}
                      className={`rounded-2xl border p-5 text-left text-lg transition ${
                        answer === option
                          ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                          : "border-slate-700 bg-slate-950"
                      }`}
                    >
                      {option}
                    </button>
                  ))}

                </div>
              )}

              {question.type === "checkbox" && (
                <div className="grid gap-3">

                  {question.options?.map((option) => (
                    <button
                      key={option}
                      disabled={confirmed}
                      onClick={() => setAnswer(option)}
                      className={`rounded-2xl border p-5 text-left text-lg ${
                        answer === option
                          ? "border-cyan-400 bg-cyan-400/10 text-cyan-300"
                          : "border-slate-700 bg-slate-950"
                      }`}
                    >
                      {option}
                    </button>
                  ))}

                </div>
              )}

              {question.type === "date" && (
                <input
                  type="date"
                  value={answer}
                  disabled={confirmed}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-6 py-5 text-xl"
                />
              )}

              {question.type === "time" && (
                <input
                  type="time"
                  value={answer}
                  disabled={confirmed}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="rounded-2xl border border-slate-700 bg-slate-950 px-6 py-5 text-xl"
                />
              )}

              {question.type === "scale" && (
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={answer}
                  disabled={confirmed}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Speak a number"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-6 py-5 text-xl"
                />
              )}

              {/* CONFIRMATION */}

              {!confirmed ? (

                <button
                  onClick={saveConfirmedAnswer}
                  disabled={!answer.trim()}
                  className="mt-8 w-full rounded-2xl bg-white px-6 py-5 text-xl font-bold text-slate-950 disabled:opacity-30"
                >
                  ✓ CONFIRM ANSWER
                </button>

              ) : (

                <div className="mt-8 space-y-4">

                  <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-6">

                    <div className="text-sm font-bold text-emerald-400">
                      ANSWER CONFIRMED
                    </div>

                    <div className="mt-2 text-2xl font-bold">
                      {answer}
                    </div>

                  </div>

                  <button
                    onClick={changeAnswer}
                    className="w-full rounded-2xl border border-slate-700 px-6 py-4 font-semibold"
                  >
                    ↻ CHANGE ANSWER
                  </button>

                  <button
                    onClick={nextQuestion}
                    className="w-full rounded-2xl bg-cyan-400 px-6 py-5 text-xl font-bold text-slate-950"
                  >
                    {current < questions.length - 1
                      ? "NEXT QUESTION →"
                      : "REVIEW FORM →"}
                  </button>

                </div>

              )}

              {error && (
                <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
                  {error}
                </div>
              )}

            </div>

          </section>
        )}

        {/* REVIEW */}

        {showReview && !submitted && (
          <section className="rounded-3xl border border-slate-800 bg-slate-900 p-8">

            <div className="mb-8">
              <p className="text-sm font-semibold text-cyan-400">
                FINAL SAFETY CHECK
              </p>

              <h2 className="mt-2 text-3xl font-bold">
                Review before submission
              </h2>

              <p className="mt-3 text-slate-400">
                ADAPT never submits an answer without
                confirmation.
              </p>
            </div>

            <div className="space-y-3">

              {answers.map((item) => (
                <div
                  key={item.questionId}
                  className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
                >
                  <div className="text-sm text-slate-500">
                    {item.question}
                  </div>

                  <div className="mt-1 text-xl font-semibold">
                    {item.answer}
                  </div>
                </div>
              ))}

            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">

              <button
                onClick={() => setShowReview(false)}
                className="rounded-2xl border border-slate-700 px-6 py-5 font-bold"
              >
                ← REVIEW AGAIN
              </button>

              <button
                onClick={submitForm}
                disabled={loading}
                className="rounded-2xl bg-cyan-400 px-6 py-5 text-xl font-bold text-slate-950 disabled:opacity-40"
              >
                {loading ? "SUBMITTING..." : "✓ SUBMIT FORM"}
              </button>

            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
                {error}
              </div>
            )}

          </section>
        )}

        {/* SUCCESS */}

        {submitted && (
          <section className="rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-12 text-center">

            <div className="text-6xl">✓</div>

            <h2 className="mt-6 text-4xl font-bold">
              Form Submitted
            </h2>

            <p className="mt-4 text-lg text-slate-300">
              ADAPT successfully completed the form.
            </p>

            <div className="mt-8 rounded-2xl bg-slate-950 p-6">
              <div className="text-sm text-slate-500">
                ACCESSIBLE COMPLETION
              </div>

              <div className="mt-2 text-xl font-semibold text-emerald-400">
                Voice → Confirmation → Submission
              </div>
            </div>

          </section>
        )}

        <footer className="mt-10 border-t border-slate-800 pt-5 text-sm text-slate-500">
          ADAPT — Accessible Digital Interaction Platform
        </footer>

      </div>
    </main>
  );
}