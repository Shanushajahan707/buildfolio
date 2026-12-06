"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CommunityApiError,
  deleteDiscussion,
  deleteReply,
  getDiscussion,
  getProjectDiscussions,
  submitDiscussion,
  submitReply,
  updateDiscussion,
  updateReply,
} from "@/lib/community";
import { ReportButton } from "@/components/community/ReportDialog";
import {
  Badge,
  DISCUSSION_CATEGORY_LABELS,
  FieldLabel,
  formatCommunityDate,
  inputClass,
} from "@/components/community/ui";
import {
  DISCUSSION_CATEGORIES,
  type DiscussionCategory,
  type PublicDiscussion,
  type PublicDiscussionDetail,
  type PublicDiscussionList,
  type PublicReply,
} from "@/types/community";

const PAGE_SIZE = 10;

interface AuthorFields {
  authorName: string;
  email: string;
}

const emptyAuthor: AuthorFields = { authorName: "", email: "" };

function DiscussionCard({
  discussion,
  slug,
  onChanged,
}: {
  discussion: PublicDiscussion;
  slug: string;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<PublicDiscussionDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyAuthor, setReplyAuthor] = useState<AuthorFields>(emptyAuthor);
  const [replyPending, setReplyPending] = useState(false);
  const [replyNotice, setReplyNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<"discussion" | string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    try {
      setDetail(await getDiscussion(discussion.id));
      setDetailError(null);
    } catch (err) {
      setDetailError(
        err instanceof CommunityApiError ? err.message : "Could not load the discussion.",
      );
    }
  }, [discussion.id]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next || detail) {
      void loadDetail();
    }
  };

  const postReply = async (event: FormEvent) => {
    event.preventDefault();
    if (replyContent.trim().length < 2 || replyPending) return;
    setReplyPending(true);
    setActionError(null);
    try {
      const result = await submitReply(discussion.id, slug, {
        content: replyContent.trim(),
        authorName: replyAuthor.authorName.trim() || undefined,
        email: replyAuthor.email.trim() || undefined,
      });
      setReplyContent("");
      setReplyNotice(
        result.moderation === "approved"
          ? "Reply posted."
          : "Reply submitted — it will appear after review.",
      );
      await loadDetail();
      onChanged();
    } catch (err) {
      setActionError(
        err instanceof CommunityApiError ? err.message : "Could not post the reply.",
      );
    } finally {
      setReplyPending(false);
    }
  };

  const saveDiscussionEdit = async () => {
    try {
      await updateDiscussion(discussion.id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setEditing(null);
      setReplyNotice("Update submitted — it will be reviewed again.");
      await loadDetail();
      onChanged();
    } catch (err) {
      setActionError(err instanceof CommunityApiError ? err.message : "Could not save.");
    }
  };

  const removeDiscussion = async () => {
    try {
      await deleteDiscussion(discussion.id);
      onChanged();
    } catch (err) {
      setActionError(err instanceof CommunityApiError ? err.message : "Could not delete.");
    }
  };

  const saveReplyEdit = async (reply: PublicReply) => {
    try {
      await updateReply(reply.id, { content: editContent.trim() });
      setEditing(null);
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof CommunityApiError ? err.message : "Could not save.");
    }
  };

  const removeReply = async (reply: PublicReply) => {
    try {
      await deleteReply(reply.id);
      await loadDetail();
      onChanged();
    } catch (err) {
      setActionError(err instanceof CommunityApiError ? err.message : "Could not delete.");
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-surface/70 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{DISCUSSION_CATEGORY_LABELS[discussion.category]}</Badge>
        {discussion.pinned ? <Badge tone="accent">Pinned</Badge> : null}
        {discussion.locked ? <Badge tone="warn">Locked</Badge> : null}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="mt-2 block w-full text-left"
      >
        <h3 className="font-display text-lg text-foreground transition-colors hover:text-accent">
          {discussion.title}
        </h3>
        <p className="mt-1 text-xs text-muted">
          {discussion.authorName} · {formatCommunityDate(discussion.createdAt)} ·{" "}
          {discussion.replyCount} {discussion.replyCount === 1 ? "reply" : "replies"}
        </p>
      </button>

      {open ? (
        <div className="mt-4 border-t border-border pt-4">
          {editing === "discussion" ? (
            <div>
              <input
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                maxLength={140}
                className={inputClass}
                aria-label="Edit discussion title"
              />
              <textarea
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
                rows={5}
                maxLength={5000}
                className={`${inputClass} mt-2`}
                aria-label="Edit discussion content"
              />
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => void saveDiscussionEdit()}
                  className="rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-background"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-full border border-border px-3 py-1.5 text-xs text-muted"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-6 text-muted">
              {detail?.content ?? discussion.content}
            </p>
          )}

          {detail?.viewerIsAuthor ? (
            <div className="mt-3 flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setEditing("discussion");
                  setEditTitle(detail.title);
                  setEditContent(detail.content);
                }}
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => void removeDiscussion()}
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-red-300"
              >
                Delete
              </button>
            </div>
          ) : null}

          <div className="mt-5 space-y-4">
            {detailError ? (
              <p role="alert" className="text-sm text-red-300">{detailError}</p>
            ) : detail === null ? (
              <p className="text-sm text-muted">Loading replies…</p>
            ) : detail.replies.length === 0 ? (
              <p className="text-sm text-muted">No replies yet.</p>
            ) : (
              detail.replies.map((reply) => (
                <div
                  key={reply.id}
                  className={`rounded-xl border p-4 ${
                    reply.isAdminReply
                      ? "border-accent/30 bg-accent/5"
                      : "border-border bg-background/50"
                  }`}
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    {reply.authorName}
                    {reply.isAdminReply ? " · Maintainer" : ""} ·{" "}
                    {formatCommunityDate(reply.createdAt)}
                  </p>
                  {editing === reply.id ? (
                    <div className="mt-2">
                      <textarea
                        value={editContent}
                        onChange={(event) => setEditContent(event.target.value)}
                        rows={3}
                        maxLength={3000}
                        className={inputClass}
                        aria-label="Edit reply"
                      />
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveReplyEdit(reply)}
                          className="rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-background"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="rounded-full border border-border px-3 py-1.5 text-xs text-muted"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">
                      {reply.content}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-4">
                    {reply.viewerIsAuthor && editing !== reply.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(reply.id);
                            setEditContent(reply.content);
                          }}
                          className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeReply(reply)}
                          className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-red-300"
                        >
                          Delete
                        </button>
                      </>
                    ) : null}
                    <ReportButton
                      contentType="reply"
                      contentId={reply.id}
                      projectSlug={slug}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          {detail && !detail.locked ? (
            <form onSubmit={(event) => void postReply(event)} className="mt-5">
              <FieldLabel>Reply</FieldLabel>
              <textarea
                value={replyContent}
                onChange={(event) => setReplyContent(event.target.value)}
                rows={3}
                maxLength={3000}
                required
                className={`${inputClass} mt-1.5`}
                placeholder="Share technical thoughts or answers…"
              />
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={replyAuthor.authorName}
                  onChange={(event) =>
                    setReplyAuthor((current) => ({ ...current, authorName: event.target.value }))
                  }
                  maxLength={60}
                  className={inputClass}
                  placeholder="Name (optional)"
                  aria-label="Your name"
                />
                <input
                  type="email"
                  value={replyAuthor.email}
                  onChange={(event) =>
                    setReplyAuthor((current) => ({ ...current, email: event.target.value }))
                  }
                  maxLength={200}
                  className={inputClass}
                  placeholder="Email (optional, private)"
                  aria-label="Your email"
                />
              </div>
              {replyNotice ? (
                <p role="status" className="mt-2 text-xs text-accent">
                  {replyNotice}
                </p>
              ) : null}
              {actionError ? (
                <p role="alert" className="mt-2 text-xs text-red-300">
                  {actionError}
                </p>
              ) : null}
              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={replyPending || replyContent.trim().length < 2}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-background transition-opacity disabled:opacity-60"
                >
                  {replyPending ? "Sending…" : "Post reply"}
                </button>
              </div>
            </form>
          ) : detail?.locked ? (
            <p className="mt-4 text-sm text-muted">This discussion is locked.</p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function DiscussionsPanel({ slug }: { slug: string }) {
  const [data, setData] = useState<PublicDiscussionList | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    category: "general" as DiscussionCategory,
    title: "",
    content: "",
    authorName: "",
    email: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(
    async (targetPage: number, append: boolean) => {
      try {
        const result = await getProjectDiscussions(slug, targetPage, PAGE_SIZE);
        setData((current) =>
          append && current
            ? { ...result, items: [...current.items, ...result.items] }
            : result,
        );
        setError(null);
      } catch (err) {
        setError(
          err instanceof CommunityApiError ? err.message : "Could not load discussions.",
        );
      }
    },
    [slug],
  );

  useEffect(() => {
    let active = true;
    getProjectDiscussions(slug, 1, PAGE_SIZE)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof CommunityApiError ? err.message : "Could not load discussions.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const loadMore = async () => {
    const next = page + 1;
    setLoadingMore(true);
    await load(next, true);
    setPage(next);
    setLoadingMore(false);
  };

  const refresh = () => {
    void load(1, false);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.title.trim().length < 3) {
      setFormError("Title must be at least 3 characters.");
      return;
    }
    if (form.content.trim().length < 10) {
      setFormError("Please add more detail (10+ characters).");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await submitDiscussion(slug, {
        category: form.category,
        title: form.title.trim(),
        content: form.content.trim(),
        authorName: form.authorName.trim() || undefined,
        email: form.email.trim() || undefined,
      });
      setForm({ category: "general", title: "", content: "", authorName: "", email: "" });
      setShowForm(false);
      setNotice("Discussion submitted — it will appear after review.");
      refresh();
    } catch (err) {
      setFormError(
        err instanceof CommunityApiError ? err.message : "Submission failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Technical questions, implementation notes and project discussions.
        </p>
        <button
          type="button"
          onClick={() => setShowForm((open) => !open)}
          className="rounded-full border border-accent/50 px-4 py-2 text-sm text-accent transition-colors hover:bg-accent/10"
        >
          {showForm ? "Close form" : "Start a discussion"}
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
                  setForm((current) => ({
                    ...current,
                    category: event.target.value as DiscussionCategory,
                  }))
                }
                className={inputClass}
              >
                {DISCUSSION_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {DISCUSSION_CATEGORY_LABELS[value]}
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
                placeholder="What do you want to discuss?"
              />
            </div>
          </div>
          <div className="mt-4">
            <FieldLabel>Description</FieldLabel>
            <textarea
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              maxLength={5000}
              required
              rows={5}
              className={inputClass}
              placeholder="Provide context, code snippets or questions…"
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input
              value={form.authorName}
              onChange={(event) => setForm((current) => ({ ...current, authorName: event.target.value }))}
              maxLength={60}
              className={inputClass}
              placeholder="Name (optional)"
              aria-label="Your name"
            />
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              maxLength={200}
              className={inputClass}
              placeholder="Email (optional, private)"
              aria-label="Your email"
            />
          </div>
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
              {submitting ? "Sending…" : "Start discussion"}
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
          data.items.map((discussion) => (
            <DiscussionCard
              key={discussion.id}
              discussion={discussion}
              slug={slug}
              onChanged={refresh}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center">
            <p className="text-sm text-muted">
              No public discussions yet. Start a technical conversation about this project.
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
