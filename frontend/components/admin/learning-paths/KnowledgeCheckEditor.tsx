"use client";

import { inputCls, labelCls, newItemId } from "./ResourcePicker";
import type {
  KnowledgeQuestion,
  KnowledgeQuestionKind,
} from "@/types/learning-path";

const QUESTION_KINDS: { value: KnowledgeQuestionKind; label: string }[] = [
  { value: "single-choice", label: "Single choice" },
  { value: "multiple-choice", label: "Multiple choice" },
  { value: "true-false", label: "True / false" },
  { value: "short-text", label: "Short text" },
];

function usesOptions(kind: KnowledgeQuestionKind): boolean {
  return kind === "single-choice" || kind === "multiple-choice" || kind === "true-false";
}

export function KnowledgeCheckEditor({
  questions,
  passScorePercent,
  onChange,
}: {
  questions: KnowledgeQuestion[];
  passScorePercent: number | undefined;
  onChange: (
    questions: KnowledgeQuestion[],
    passScorePercent: number | undefined,
  ) => void;
}) {
  function updateQuestion(index: number, next: KnowledgeQuestion) {
    onChange(
      questions.map((q, i) => (i === index ? next : q)),
      passScorePercent,
    );
  }

  function addQuestion() {
    onChange(
      [
        ...questions,
        {
          id: newItemId("q"),
          prompt: "",
          kind: "single-choice",
          options: [
            { id: newItemId("opt"), label: "" },
            { id: newItemId("opt"), label: "" },
          ],
          correctOptionIds: [],
          acceptedAnswers: [],
          points: 1,
        },
      ],
      passScorePercent,
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <p className="text-xs text-muted">
          Correct answers are stored server-side and only revealed after a
          visitor submits the assessment.
        </p>
        <label className="flex items-center gap-2 text-xs text-muted">
          Pass score %
          <input
            type="number"
            min={0}
            max={100}
            value={passScorePercent ?? 70}
            onChange={(event) =>
              onChange(
                questions,
                event.target.value === ""
                  ? undefined
                  : Math.max(0, Math.min(100, Number(event.target.value))),
              )
            }
            className={`${inputCls} w-20`}
            aria-label="Pass score percent"
          />
        </label>
      </div>

      {questions.map((question, qIndex) => {
        const choice = usesOptions(question.kind);
        return (
          <div
            key={question.id}
            className="space-y-3 rounded-xl border border-border bg-surface/60 p-3"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                Q{qIndex + 1}
              </span>
              <select
                value={question.kind}
                onChange={(event) => {
                  const kind = event.target.value as KnowledgeQuestionKind;
                  const next: KnowledgeQuestion = { ...question, kind };
                  if (kind === "true-false" && next.options.length !== 2) {
                    next.options = [
                      { id: newItemId("opt"), label: "True" },
                      { id: newItemId("opt"), label: "False" },
                    ];
                    next.correctOptionIds = next.correctOptionIds.filter((id) =>
                      next.options.some((o) => o.id === id),
                    );
                  }
                  if (!usesOptions(kind)) {
                    next.options = [];
                    next.correctOptionIds = [];
                  }
                  updateQuestion(qIndex, next);
                }}
                className={`${inputCls} w-auto`}
                aria-label={`Question ${qIndex + 1} kind`}
              >
                {QUESTION_KINDS.map((kind) => (
                  <option key={kind.value} value={kind.value}>
                    {kind.label}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1 text-xs text-muted">
                Points
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={question.points}
                  onChange={(event) =>
                    updateQuestion(qIndex, {
                      ...question,
                      points: Math.max(0, Number(event.target.value) || 0),
                    })
                  }
                  className={`${inputCls} w-20`}
                  aria-label={`Question ${qIndex + 1} points`}
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    questions.filter((_, i) => i !== qIndex),
                    passScorePercent,
                  )
                }
                className="ml-auto text-xs text-muted transition-colors hover:text-red-300"
                aria-label={`Remove question ${qIndex + 1}`}
              >
                Remove
              </button>
            </div>

            <textarea
              value={question.prompt}
              onChange={(event) =>
                updateQuestion(qIndex, { ...question, prompt: event.target.value })
              }
              rows={2}
              className={inputCls}
              placeholder="Question prompt"
              aria-label={`Question ${qIndex + 1} prompt`}
            />

            {choice ? (
              <div className="space-y-2">
                <p className={labelCls}>Options — check the correct one(s)</p>
                {question.options.map((option, oIndex) => {
                  const checked = question.correctOptionIds.includes(option.id);
                  return (
                    <div key={option.id} className="flex items-center gap-2">
                      <input
                        type={
                          question.kind === "multiple-choice"
                            ? "checkbox"
                            : "radio"
                        }
                        name={`q-${question.id}-correct`}
                        checked={checked}
                        onChange={(event) => {
                          const ids = new Set(question.correctOptionIds);
                          if (event.target.checked) ids.add(option.id);
                          else ids.delete(option.id);
                          updateQuestion(qIndex, {
                            ...question,
                            correctOptionIds: [...ids],
                          });
                        }}
                        aria-label={`Option ${oIndex + 1} correct`}
                      />
                      <input
                        value={option.label}
                        onChange={(event) =>
                          updateQuestion(qIndex, {
                            ...question,
                            options: question.options.map((o, i) =>
                              i === oIndex
                                ? { ...o, label: event.target.value }
                                : o,
                            ),
                          })
                        }
                        className={inputCls}
                        placeholder={`Option ${oIndex + 1}`}
                        aria-label={`Option ${oIndex + 1} label`}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateQuestion(qIndex, {
                            ...question,
                            options: question.options.filter(
                              (_, i) => i !== oIndex,
                            ),
                            correctOptionIds: question.correctOptionIds.filter(
                              (id) => id !== option.id,
                            ),
                          })
                        }
                        className="text-xs text-muted hover:text-red-300"
                        aria-label={`Remove option ${oIndex + 1}`}
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    updateQuestion(qIndex, {
                      ...question,
                      options: [
                        ...question.options,
                        { id: newItemId("opt"), label: "" },
                      ],
                    })
                  }
                  className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                >
                  + Option
                </button>
              </div>
            ) : (
              <div>
                <label className={labelCls}>Accepted answers (one per line)</label>
                <textarea
                  value={question.acceptedAnswers.join("\n")}
                  onChange={(event) =>
                    updateQuestion(qIndex, {
                      ...question,
                      acceptedAnswers: event.target.value
                        .split("\n")
                        .map((line) => line.trim())
                        .filter((line) => line.length > 0),
                    })
                  }
                  rows={2}
                  className={inputCls}
                  placeholder={"e.g. hypertext transfer protocol\nhttp"}
                  aria-label={`Question ${qIndex + 1} accepted answers`}
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Hint (optional)</label>
                <input
                  value={question.hint ?? ""}
                  onChange={(event) =>
                    updateQuestion(qIndex, {
                      ...question,
                      hint: event.target.value || undefined,
                    })
                  }
                  className={inputCls}
                  aria-label={`Question ${qIndex + 1} hint`}
                />
              </div>
              <div>
                <label className={labelCls}>Explanation (shown after submit)</label>
                <input
                  value={question.explanation ?? ""}
                  onChange={(event) =>
                    updateQuestion(qIndex, {
                      ...question,
                      explanation: event.target.value || undefined,
                    })
                  }
                  className={inputCls}
                  aria-label={`Question ${qIndex + 1} explanation`}
                />
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={addQuestion}
        className="rounded-full border border-border px-4 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
      >
        + Question
      </button>
    </div>
  );
}
