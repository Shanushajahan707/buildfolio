"use client";

import { useCallback, useMemo, useState } from "react";
import type {
  LearningAssessmentResult,
  PublicKnowledgeQuestion,
  PublicLearningPathItem,
} from "@/types/learning-path";
import { submitLearningAssessment } from "@/lib/learning-paths/assessments";
import { trackEvent } from "@/lib/analytics";

export function KnowledgeCheck({
  pathSlug,
  item,
  onResult,
}: {
  pathSlug: string;
  item: PublicLearningPathItem;
  onResult?: ((result: LearningAssessmentResult) => void) | undefined;
}) {
  const questions = useMemo(
    () => item.resource.questions ?? [],
    [item.resource.questions],
  );
  const passScore = item.resource.passScorePercent ?? 70;
  // answers: questionId -> selected option ids | text
  const [answers, setAnswers] = useState<Record<string, string[] | string>>({});
  const [result, setResult] = useState<LearningAssessmentResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHints, setShowHints] = useState<Record<string, boolean>>({});

  const answeredCount = questions.filter((q) => {
    const answer = answers[q.id];
    return Array.isArray(answer) ? answer.length > 0 : Boolean(answer);
  }).length;

  const setOption = useCallback(
    (question: PublicKnowledgeQuestion, optionId: string) => {
      if (result) return;
      setAnswers((prev) => {
        const current = prev[question.id];
        const selected = Array.isArray(current) ? current : [];
        if (question.kind === "multiple-choice") {
          const next = selected.includes(optionId)
            ? selected.filter((id) => id !== optionId)
            : [...selected, optionId];
          return { ...prev, [question.id]: next };
        }
        return { ...prev, [question.id]: [optionId] };
      });
    },
    [result],
  );

  const setText = useCallback(
    (questionId: string, text: string) => {
      if (result) return;
      setAnswers((prev) => ({ ...prev, [questionId]: text }));
    },
    [result],
  );

  const submit = useCallback(async () => {
    if (submitting || result) return;
    setSubmitting(true);
    setError(null);
    const payload = questions.map((question) => {
      const answer = answers[question.id];
      if (question.kind === "short-text") {
        return {
          questionId: question.id,
          text: typeof answer === "string" ? answer : "",
        };
      }
      return {
        questionId: question.id,
        selectedOptionIds: Array.isArray(answer) ? answer : [],
      };
    });
    const response = await submitLearningAssessment(pathSlug, item.id, payload);
    setSubmitting(false);
    if (!response) {
      setError("Could not submit your answers. Please try again.");
      return;
    }
    setResult(response);
    trackEvent({
      eventType: "learning_assessment_submitted",
      pagePath: `/learning-paths/${pathSlug}/learn`,
      metadata: {
        learningPath: pathSlug,
        itemId: item.id,
        itemType: item.type,
        score: response.percent,
        outcome: response.passed ? "passed" : "failed",
      },
    });
    onResult?.(response);
  }, [answers, item.id, item.type, pathSlug, questions, result, submitting, onResult]);

  const retry = useCallback(() => {
    setResult(null);
    setAnswers({});
    setError(null);
  }, []);

  if (questions.length === 0) {
    return (
      <p className="text-sm text-muted">This knowledge check has no questions.</p>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface/60 px-4 py-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {answeredCount} of {questions.length} answered · pass at {passScore}%
        </p>
        {!result ? (
          <button
            type="button"
            onClick={submit}
            disabled={answeredCount === 0 || submitting}
            className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Submitting…" : "Submit answers"}
          </button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/5 px-4 py-3 text-sm text-red-300">
          {error}
        </p>
      ) : null}

      {questions.map((question, index) => {
        const answer = answers[question.id];
        const selected = Array.isArray(answer) ? answer : [];
        const questionResult = result?.results.find(
          (r) => r.questionId === question.id,
        );
        return (
          <fieldset
            key={question.id}
            className="rounded-2xl border border-border bg-surface/50 p-5"
          >
            <legend className="sr-only">Question {index + 1}</legend>
            <div className="flex items-start justify-between gap-4">
              <p className="text-base font-medium leading-7 text-foreground">
                <span className="mr-2 font-mono text-xs text-muted">
                  {index + 1}.
                </span>
                {question.prompt}
              </p>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-muted">
                {question.points} pt{question.points === 1 ? "" : "s"}
              </span>
            </div>

            {question.kind === "short-text" ? (
              <div className="mt-4">
                <label
                  htmlFor={`q-${question.id}`}
                  className="sr-only"
                >
                  Your answer
                </label>
                <input
                  id={`q-${question.id}`}
                  type="text"
                  value={typeof answer === "string" ? answer : ""}
                  onChange={(event) => setText(question.id, event.target.value)}
                  disabled={Boolean(result)}
                  placeholder="Type your answer…"
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none disabled:opacity-60"
                />
              </div>
            ) : (
              <div className="mt-4 space-y-2" role={question.kind === "multiple-choice" ? "group" : undefined}>
                {question.options.map((option) => {
                  const isSelected = selected.includes(option.id);
                  const isCorrect = questionResult?.correctOptionIds?.includes(
                    option.id,
                  );
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 transition-colors ${
                        isSelected
                          ? "border-accent bg-accent/10 text-foreground"
                          : "border-border text-foreground/90 hover:border-accent/60"
                      } ${result ? "cursor-default" : ""}`}
                    >
                      <input
                        type={
                          question.kind === "multiple-choice"
                            ? "checkbox"
                            : "radio"
                        }
                        name={`q-${question.id}`}
                        checked={isSelected}
                        disabled={Boolean(result)}
                        onChange={() => setOption(question, option.id)}
                        className="mt-1 accent-[var(--color-accent,#7dd3fc)]"
                      />
                      <span className="min-w-0 flex-1">
                        {option.label}
                        {result && isCorrect ? (
                          <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                            Correct
                          </span>
                        ) : null}
                        {result && isSelected && questionResult && !questionResult.correct && question.kind !== "short-text" ? (
                          <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-red-300">
                            Incorrect
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {question.hint && !result ? (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() =>
                    setShowHints((prev) => ({
                      ...prev,
                      [question.id]: !prev[question.id],
                    }))
                  }
                  className="font-mono text-[10px] uppercase tracking-wider text-muted underline-offset-2 hover:text-foreground hover:underline"
                >
                  {showHints[question.id] ? "Hide hint" : "Show hint"}
                </button>
                {showHints[question.id] ? (
                  <p className="mt-2 rounded-lg border border-border bg-raised/50 px-3 py-2 text-sm text-muted">
                    {question.hint}
                  </p>
                ) : null}
              </div>
            ) : null}

            {result && questionResult ? (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${
                  questionResult.correct
                    ? "border-emerald-400/30 bg-emerald-400/5 text-foreground/90"
                    : "border-amber-400/30 bg-amber-400/5 text-foreground/90"
                }`}
              >
                <p className="font-medium">
                  {questionResult.correct
                    ? `Correct — ${questionResult.earnedPoints}/${questionResult.maxPoints} pts`
                    : `Not quite — 0/${questionResult.maxPoints} pts`}
                </p>
                {questionResult.explanation ? (
                  <p className="mt-1 text-muted">{questionResult.explanation}</p>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        );
      })}

      {result ? (
        <div
          className={`rounded-2xl border px-6 py-6 ${
            result.passed
              ? "border-emerald-400/40 bg-emerald-400/5"
              : "border-amber-400/40 bg-amber-400/5"
          }`}
        >
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${
                result.passed
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "bg-amber-400/15 text-amber-300"
              }`}
            >
              {result.passed ? "✓" : "!"}
            </span>
            <div>
              <h3 className="text-lg font-medium text-foreground">
                {result.passed ? "Assessment passed" : "Not quite there yet"}
              </h3>
              <p className="mt-1 text-sm leading-6 text-muted">
                You scored {result.score}/{result.totalPoints} ({result.percent}
                %). Passing score is {result.passScorePercent}%.
                {result.passed
                  ? " You can mark this item complete."
                  : " Review the explanations and try again."}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {!result.passed ? (
                  <button
                    type="button"
                    onClick={retry}
                    className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-accent"
                  >
                    Retry assessment
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
