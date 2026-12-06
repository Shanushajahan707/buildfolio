"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CommunityApiError,
  deleteFeedback,
  getProjectFeedback,
  submitFeedback,
  toggleFeedbackVote,
  updateFeedback,
} from "@/lib/community";
import { ReportButton } from "@/components/community/ReportDialog";
import {
  Badge,
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_STATUS_LABELS,
  FieldLabel,
  formatCommunityDate,
  inputClass,
  statusTone,
} from "@/components/community/ui";
import {
  FEEDBACK_CATEGORIES,
  type FeedbackCategory,
  type PublicFeedback,
  type PublicFeedbackList,
} from "@/types/community";

const PAGE_SIZE = 10;

interface FormState {
  category: FeedbackCategory;
  title: string;
  content: string;
  authorName: string;
  email: string;
}

const emptyForm: FormState = {
  category: "general",
  title: "",
  content: "",
  authorName: "",
  email: "",
};

function validateForm(form: FormState): string | null {
  if (form.title.trim().length < 3) return "Title must be at least 3 characters.";
  if (form.content.trim().length < 10) return "Please share a bit more detail (10+ characters).";
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    return "That email address does not look valid.";
  }
  return null;
}

export function FeedbackPanel({ slug }: { slug: string }) {
  const [data, setData] = useState<PublicFeedbackList | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<FeedbackCategory | "all">("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");

  const load = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await getProjectFeedback(slug, {
          category: category === "all" ? undefined : category,
          page: targetPage,
          limit: PAGE_SIZE,
        });
        setData((current) =>
          append && current ? { ...result, items: [...current.items, ...result.items] } : result,
        );
        setError(null);
      } catch (err) {
        setError(
          err instanceof CommunityApiError ? err.message : "Could not load feedback.",
        );
      }
    },
    [slug, category],
  );

  useEffect(() => {
    let active = true;
    getProjectFeedback(slug, {
      category: category === "all" ? undefined : category,
      page: 1,
      limit: PAGE_SIZE,
    })
      .then((result) => {
        if (!active) return;
        setData(result);
        setPage(1);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof CommunityApiError ? err.message : "Could not load feedback.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, category]);

  const loadMore = async () => {
    const next = page + 1;
    setLoadingMore(true);
    await load(next, true);
    setPage(next);
    setLoadingMore(false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateForm(form);
    if (validation) {
      setFormError(validation);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await submitFeedback(slug, {
        category: form.category,
        title: form.title.trim(),
        content: form.content.trim(),
        authorName: form.authorName.trim() || undefined,
        email: form.email.trim() || undefined,
      });
      setForm(emptyForm);
      setShowForm(false);
      setNotice("Thanks — your feedback was received and will appear after review.");
      setData(null);
      setLoading(true);
      await load(1, false);
      setLoading(false);
    } catch (err) {
      setFormError(
        err instanceof CommunityApiError ? err.message : "Submission failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const vote = async (item: PublicFeedback) => {
    try {
      const result = await toggleFeedbackVote(item.id, slug);
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((entry) =>
                entry.id === item.id
                  ? { ...entry, voteCount: result.voteCount, viewerVoted: result.viewerVoted }
                  : entry,
              ),
            }
          : current,
      );
    } catch {
      setError("Could not register your vote.");
    }
  };

  const remove = async (item: PublicFeedback) => {
    try {
      await deleteFeedback(item.id);
      setData((current) =>
        current
          ? { ...current, items: current.items.filter((entry) => entry.id !== item.id), total: current.total - 1 }
          : current,
      );
    } catch (err) {
      setError(err instanceof CommunityApiError ? err.message : "Could not delete.");
    }
  };

  const saveEdit = async (item: PublicFeedback) => {
    try {
      await updateFeedback(item.id, { content: editContent.trim() });
      setEditingId(null);
      setNotice("Update submitted — it will be reviewed again before appearing publicly.");
      await load(1, false);
    } catch (err) {
      setError(err instanceof CommunityApiError ? err.message : "Could not save changes.");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FieldLabel>Filter</FieldLabel>
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value as FeedbackCategory | "all");
              setPage(1);
              setLoading(true);
            }}
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground focus:border-accent focus:outline-none"
            aria-label="Filter feedback by category"
          >
            <option value="all">All</option>
            {FEEDBACK_CATEGORIES.map((value) => (
              <option key={value} value={value}>
                {FEEDBACK_CATEGORY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((open) => !open)}
          className="rounded-full border border-accent/50 px-4 py-2 text-sm text-accent transition-colors hover:bg-accent/10"
        >
          {showForm ? "Close form" : "Share feedback"}
        </button>
      </div>

      {notice ? (
        <p role="status" className="mt-4 rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-accent">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      {showForm ? (
        <form
          onSubmit={(event) => void submit(event)}
          className="mt-5 rounded-2xl border border-border bg-surface/70 p-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>Category</FieldLabel>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({ ...current, category: event.target.value as FeedbackCategory }))
                }
                className={inputClass}
              >
                {FEEDBACK_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {FEEDBACK_CATEGORY_LABELS[value]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Title</FieldLabel>
              <input
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                maxLength={140}
                required
                className={inputClass}
                placeholder="Short summary"
              />
            </div>
          </div>
          <div className="mt-4">
            <FieldLabel>Details</FieldLabel>
            <textarea
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              maxLength={5000}
              required
              rows={5}
              className={inputClass}
              placeholder="What happened? What would you suggest? Include technical details if relevant."
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel>Name (optional)</FieldLabel>
              <input
                value={form.authorName}
                onChange={(event) => setForm((current) => ({ ...current, authorName: event.target.value }))}
                maxLength={60}
                className={inputClass}
                placeholder="Anonymous"
              />
            </div>
            <div>
              <FieldLabel>Email (optional, private)</FieldLabel>
              <input
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                maxLength={200}
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            Submissions are reviewed before appearing publicly. Your email is never displayed.
          </p>
          {formError ? (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {formError}
            </p>
          ) : null}
          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-background transition-opacity disabled:opacity-60"
            >
              {submitting ? "Sending…" : "Submit feedback"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-surface/60" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          data.items.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-border bg-surface/70 p-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary">{FEEDBACK_CATEGORY_LABELS[item.category]}</Badge>
                <Badge tone={statusTone(item.status)}>{FEEDBACK_STATUS_LABELS[item.status]}</Badge>
                {item.pinned ? <Badge tone="accent">Pinned</Badge> : null}
              </div>
              <h3 className="mt-3 font-display text-lg text-foreground">{item.title}</h3>
              {editingId === item.id ? (
                <div className="mt-3">
                  <textarea
                    value={editContent}
                    onChange={(event) => setEditContent(event.target.value)}
                    rows={4}
                    maxLength={5000}
                    className={inputClass}
                    aria-label="Edit feedback content"
                  />
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void saveEdit(item)}
                      className="rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-background"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-muted"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
                  {item.content}
                </p>
              )}
              {item.adminResponse ? (
                <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
                    Response{item.adminResponseAt ? ` · ${formatCommunityDate(item.adminResponseAt)}` : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">
                    {item.adminResponse}
                  </p>
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted">
                  {item.authorName} · {formatCommunityDate(item.createdAt)}
                </p>
                <div className="flex items-center gap-4">
                  {item.canVote ? (
                    <button
                      type="button"
                      onClick={() => void vote(item)}
                      aria-pressed={item.viewerVoted}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                        item.viewerVoted
                          ? "border-accent/60 text-accent"
                          : "border-border text-muted hover:border-accent hover:text-accent"
                      }`}
                    >
                      <span aria-hidden="true">▲</span>
                      {item.voteCount > 0 ? item.voteCount : "Support"}
                    </button>
                  ) : null}
                  {item.viewerIsAuthor ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditContent(item.content);
                        }}
                        className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(item)}
                        className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-red-300"
                      >
                        Delete
                      </button>
                    </>
                  ) : null}
                  <ReportButton contentType="feedback" contentId={item.id} projectSlug={slug} />
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-sm text-muted">
              No public feedback yet. Be the first to share an idea or report an issue.
            </p>
          </div>
        )}
      </div>

      {data && data.page < data.totalPages ? (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="rounded-full border border-border px-5 py-2 text-sm text-foreground transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
          >
            {loadingMore ? "Loading…" : "Load more"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
