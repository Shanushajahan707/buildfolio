"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  CommunityApiError,
  submitReport,
} from "@/lib/community";
import {
  REPORT_REASON_LABELS,
  inputClass,
  FieldLabel,
} from "@/components/community/ui";
import {
  REPORT_REASONS,
  type ContentType,
  type ReportReason,
} from "@/types/community";

const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  feedback: "Feedback",
  discussion: "Discussion",
  reply: "Reply",
};

export function ReportButton({
  contentType,
  contentId,
  projectSlug,
  label = "Report",
}: {
  contentType: ContentType;
  contentId: string;
  projectSlug: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [description, setDescription] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      await submitReport({
        contentType,
        contentId,
        reason,
        description: description.trim() || undefined,
        projectSlug,
      });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof CommunityApiError ? err.message : "Could not submit the report.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setDone(false);
          setError(null);
        }}
        className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-red-300"
      >
        {label}
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${CONTENT_TYPE_LABELS[contentType].toLowerCase()}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6">
            {done ? (
              <div>
                <h3 className="font-display text-lg text-foreground">Report received</h3>
                <p className="mt-2 text-sm text-muted">
                  Thanks — the moderation team will review this {CONTENT_TYPE_LABELS[contentType].toLowerCase()}.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-5 rounded-full border border-border px-4 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={(event) => void submit(event)}>
                <h3 className="font-display text-lg text-foreground">
                  Report {CONTENT_TYPE_LABELS[contentType].toLowerCase()}
                </h3>
                <div className="mt-4">
                  <FieldLabel>Reason</FieldLabel>
                  <select
                    value={reason}
                    onChange={(event) => setReason(event.target.value as ReportReason)}
                    className={inputClass}
                  >
                    {REPORT_REASONS.map((value) => (
                      <option key={value} value={value}>
                        {REPORT_REASON_LABELS[value]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-4">
                  <FieldLabel>Details (optional)</FieldLabel>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className={inputClass}
                    placeholder="What should the moderator know?"
                  />
                </div>
                {error ? (
                  <p role="alert" className="mt-3 text-sm text-red-300">
                    {error}
                  </p>
                ) : null}
                <div className="mt-5 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="rounded-full border border-border px-4 py-2 text-sm text-muted transition-colors hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={pending}
                    className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity disabled:opacity-60"
                  >
                    {pending ? "Sending…" : "Submit report"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
