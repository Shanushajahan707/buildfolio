"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ApiError } from "@/lib/admin/client";
import {
  createDiscussionReply,
  deleteCommunityDiscussion,
  deleteCommunityFeedback,
  deleteCommunityReply,
  getCommunityDiscussion,
  getCommunityOverview,
  listCommunityDiscussions,
  listCommunityFeedback,
  listCommunityReports,
  updateCommunityDiscussion,
  updateCommunityFeedback,
  updateCommunityReply,
  updateCommunityReport,
  type CommunityDiscussionQuery,
  type CommunityFeedbackQuery,
  type CommunityReportQuery,
} from "@/lib/admin/community";
import { useToast } from "@/components/admin/toast";
import {
  Badge,
  DISCUSSION_CATEGORY_LABELS,
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_STATUS_LABELS,
  FieldLabel,
  formatCommunityDate,
  inputClass,
  statusTone,
} from "@/components/community/ui";
import {
  CONTENT_TYPES,
  FEEDBACK_STATUSES,
  MODERATION_STATUSES,
  REPORT_REASONS,
  REPORT_STATUSES,
  type AdminDiscussion,
  type AdminDiscussionDetail,
  type AdminFeedback,
  type AdminReply,
  type AdminReport,
  type CommunityOverview,
  type ContentType,
  type FeedbackStatus,
  type ModerationStatus,
  type PagedAdmin,
  type ReportStatus,
} from "@/types/community";

type Tab = "overview" | "feedback" | "discussions" | "reports";

const moderationTone: Record<ModerationStatus, "muted" | "accent" | "warn" | "primary"> = {
  pending: "warn",
  approved: "accent",
  rejected: "muted",
  hidden: "muted",
};

const reportStatusTone: Record<ReportStatus, "muted" | "accent" | "warn" | "primary"> = {
  open: "warn",
  reviewed: "primary",
  resolved: "accent",
  dismissed: "muted",
};

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface/70 p-4">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl text-foreground">{value}</p>
    </div>
  );
}

// ---------------- Feedback tab ----------------

function FeedbackRow({
  item,
  onChanged,
}: {
  item: AdminFeedback;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const [response, setResponse] = useState(item.adminResponse ?? "");
  const [pending, setPending] = useState(false);

  const patch = async (body: Parameters<typeof updateCommunityFeedback>[1]) => {
    setPending(true);
    try {
      await updateCommunityFeedback(item.id, body);
      toast.success("Feedback updated.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed."));
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    setPending(true);
    try {
      await deleteCommunityFeedback(item.id);
      toast.success("Feedback deleted.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Delete failed."));
    } finally {
      setPending(false);
    }
  };

  const saveResponse = async (event: FormEvent) => {
    event.preventDefault();
    await patch({ adminResponse: response.trim() || null });
  };

  return (
    <article className="rounded-2xl border border-border bg-surface/70 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{FEEDBACK_CATEGORY_LABELS[item.category]}</Badge>
        <Badge tone={statusTone(item.status)}>{FEEDBACK_STATUS_LABELS[item.status]}</Badge>
        <Badge tone={moderationTone[item.moderation]}>{item.moderation}</Badge>
        {item.pinned ? <Badge tone="accent">Pinned</Badge> : null}
        {item.voteCount > 0 ? <Badge tone="muted">{item.voteCount} votes</Badge> : null}
      </div>
      <h3 className="mt-2 font-display text-base text-foreground">{item.title}</h3>
      <p className="mt-1 text-xs text-muted">
        {item.author.name}
        {item.author.email ? ` · ${item.author.email}` : ""} · {item.projectSlug} ·{" "}
        {formatCommunityDate(item.createdAt)}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{item.content}</p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={item.moderation}
          disabled={pending}
          onChange={(event) => void patch({ moderation: event.target.value as ModerationStatus })}
          className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
          aria-label="Moderation status"
        >
          {MODERATION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          value={item.status}
          disabled={pending}
          onChange={(event) => void patch({ status: event.target.value as FeedbackStatus })}
          className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
          aria-label="Workflow status"
        >
          {FEEDBACK_STATUSES.map((value) => (
            <option key={value} value={value}>
              {FEEDBACK_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          onClick={() => void patch({ pinned: !item.pinned })}
          className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:text-accent"
        >
          {item.pinned ? "Unpin" : "Pin"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setExpanded((value) => !value)}
          className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:text-accent"
        >
          {expanded ? "Hide response" : "Respond"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => void remove()}
          className="rounded-full border border-red-400/40 px-3 py-1 text-xs text-red-300 transition-colors hover:bg-red-400/10"
        >
          Delete
        </button>
      </div>

      {expanded ? (
        <form onSubmit={(event) => void saveResponse(event)} className="mt-3">
          <FieldLabel>Admin response (visible publicly once approved)</FieldLabel>
          <textarea
            value={response}
            onChange={(event) => setResponse(event.target.value)}
            rows={3}
            maxLength={5000}
            className={`${inputClass} mt-1.5`}
          />
          <div className="mt-2 flex justify-end">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-accent px-4 py-1.5 text-xs font-medium text-background disabled:opacity-60"
            >
              Save response
            </button>
          </div>
        </form>
      ) : null}
    </article>
  );
}

// ---------------- Discussions tab ----------------

function ReplyRow({
  reply,
  onChanged,
}: {
  reply: AdminReply;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  const patch = async (body: Parameters<typeof updateCommunityReply>[1]) => {
    setPending(true);
    try {
      await updateCommunityReply(reply.id, body);
      toast.success("Reply updated.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed."));
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    setPending(true);
    try {
      await deleteCommunityReply(reply.id);
      toast.success("Reply deleted.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Delete failed."));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-background/50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-muted">
          {reply.author.name}
          {reply.author.email ? ` · ${reply.author.email}` : ""}
          {reply.isAdminReply ? " · maintainer" : ""} · {formatCommunityDate(reply.createdAt)}
        </p>
        <Badge tone={moderationTone[reply.moderation]}>{reply.moderation}</Badge>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">
        {reply.content}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <select
          value={reply.moderation}
          disabled={pending}
          onChange={(event) => void patch({ moderation: event.target.value as ModerationStatus })}
          className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-foreground"
          aria-label="Reply moderation status"
        >
          {MODERATION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          onClick={() => void remove()}
          className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-red-300"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function DiscussionRow({
  discussion,
  onChanged,
}: {
  discussion: AdminDiscussion;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<AdminDiscussionDetail | null>(null);
  const [replyText, setReplyText] = useState("");
  const [pending, setPending] = useState(false);

  const loadDetail = useCallback(async () => {
    try {
      setDetail(await getCommunityDiscussion(discussion.id));
    } catch (err) {
      toast.error(errorMessage(err, "Could not load discussion."));
    }
  }, [discussion.id, toast]);

  const toggleExpanded = () => {
    const next = !expanded;
    setExpanded(next);
    if (next || detail) {
      void loadDetail();
    }
  };

  const patch = async (body: Parameters<typeof updateCommunityDiscussion>[1]) => {
    setPending(true);
    try {
      await updateCommunityDiscussion(discussion.id, body);
      toast.success("Discussion updated.");
      onChanged();
      if (expanded) await loadDetail();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed."));
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    setPending(true);
    try {
      await deleteCommunityDiscussion(discussion.id);
      toast.success("Discussion deleted.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Delete failed."));
    } finally {
      setPending(false);
    }
  };

  const postReply = async (event: FormEvent) => {
    event.preventDefault();
    if (replyText.trim().length < 2 || pending) return;
    setPending(true);
    try {
      await createDiscussionReply(discussion.id, replyText.trim());
      setReplyText("");
      toast.success("Reply posted.");
      await loadDetail();
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Could not post reply."));
    } finally {
      setPending(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-surface/70 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{DISCUSSION_CATEGORY_LABELS[discussion.category]}</Badge>
        <Badge tone={moderationTone[discussion.moderation]}>{discussion.moderation}</Badge>
        {discussion.pinned ? <Badge tone="accent">Pinned</Badge> : null}
        {discussion.locked ? <Badge tone="warn">Locked</Badge> : null}
        <Badge tone="muted">{discussion.replyCount} replies</Badge>
      </div>
      <h3 className="mt-2 font-display text-base text-foreground">{discussion.title}</h3>
      <p className="mt-1 text-xs text-muted">
        {discussion.author.name}
        {discussion.author.email ? ` · ${discussion.author.email}` : ""} ·{" "}
        {discussion.projectSlug} · {formatCommunityDate(discussion.createdAt)}
      </p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">
        {detail?.content ?? discussion.content}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={discussion.moderation}
          disabled={pending}
          onChange={(event) => void patch({ moderation: event.target.value as ModerationStatus })}
          className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
          aria-label="Moderation status"
        >
          {MODERATION_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          onClick={() => void patch({ pinned: !discussion.pinned })}
          className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:text-accent"
        >
          {discussion.pinned ? "Unpin" : "Pin"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => void patch({ locked: !discussion.locked })}
          className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:text-accent"
        >
          {discussion.locked ? "Unlock" : "Lock"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={toggleExpanded}
          className="rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:text-accent"
        >
          {expanded ? "Hide replies" : "Replies"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => void remove()}
          className="rounded-full border border-red-400/40 px-3 py-1 text-xs text-red-300 transition-colors hover:bg-red-400/10"
        >
          Delete
        </button>
      </div>

      {expanded ? (
        <div className="mt-4 space-y-3 border-t border-border pt-4">
          {detail === null ? (
            <p className="text-sm text-muted">Loading replies…</p>
          ) : detail.replies.length === 0 ? (
            <p className="text-sm text-muted">No replies.</p>
          ) : (
            detail.replies.map((reply) => (
              <ReplyRow key={reply.id} reply={reply} onChanged={() => void loadDetail()} />
            ))
          )}
          <form onSubmit={(event) => void postReply(event)} className="flex gap-2">
            <input
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              maxLength={3000}
              required
              className={inputClass}
              placeholder="Reply as Project Universe…"
              aria-label="Admin reply"
            />
            <button
              type="submit"
              disabled={pending || replyText.trim().length < 2}
              className="shrink-0 rounded-full bg-accent px-4 py-2 text-xs font-medium text-background disabled:opacity-60"
            >
              Post
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
}

// ---------------- Reports tab ----------------

function ReportRow({
  report,
  onChanged,
}: {
  report: AdminReport;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [pending, setPending] = useState(false);

  const patch = async (body: Parameters<typeof updateCommunityReport>[1]) => {
    setPending(true);
    try {
      await updateCommunityReport(report.id, body);
      toast.success("Report updated.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Update failed."));
    } finally {
      setPending(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-surface/70 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="primary">{report.contentType}</Badge>
        <Badge tone={reportStatusTone[report.status]}>{report.status}</Badge>
        <Badge tone="muted">{report.reason}</Badge>
      </div>
      <p className="mt-2 font-mono text-xs text-muted">
        {report.contentType}:{report.contentId}
        {report.projectSlug ? ` · ${report.projectSlug}` : ""} ·{" "}
        {formatCommunityDate(report.createdAt)}
      </p>
      {report.description ? (
        <p className="mt-2 text-sm leading-6 text-muted">{report.description}</p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          value={report.status}
          disabled={pending}
          onChange={(event) => void patch({ status: event.target.value as ReportStatus })}
          className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
          aria-label="Report status"
        >
          {REPORT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select
          value={report.reason}
          disabled={pending}
          onChange={(event) =>
            void patch({
              reason: event.target.value as (typeof REPORT_REASONS)[number],
            })
          }
          className="rounded-full border border-border bg-background px-3 py-1 text-xs text-foreground"
          aria-label="Report reason"
        >
          {REPORT_REASONS.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}

// ---------------- Dashboard ----------------

export function CommunityDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<CommunityOverview | null>(null);
  const [feedback, setFeedback] = useState<PagedAdmin<AdminFeedback> | null>(null);
  const [discussions, setDiscussions] = useState<PagedAdmin<AdminDiscussion> | null>(null);
  const [reports, setReports] = useState<PagedAdmin<AdminReport> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feedbackQuery, setFeedbackQuery] = useState<CommunityFeedbackQuery>({
    moderation: undefined,
    q: "",
  });
  const [discussionQuery, setDiscussionQuery] = useState<CommunityDiscussionQuery>({
    moderation: undefined,
    q: "",
  });
  const [reportQuery, setReportQuery] = useState<CommunityReportQuery>({
    status: "open",
  });

  const loadOverview = useCallback(async () => {
    try {
      setOverview(await getCommunityOverview());
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to load community overview."));
    }
  }, []);

  const loadFeedback = useCallback(async () => {
    try {
      setFeedback(await listCommunityFeedback(feedbackQuery));
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to load feedback."));
    }
  }, [feedbackQuery]);

  const loadDiscussions = useCallback(async () => {
    try {
      setDiscussions(await listCommunityDiscussions(discussionQuery));
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to load discussions."));
    }
  }, [discussionQuery]);

  const loadReports = useCallback(async () => {
    try {
      setReports(await listCommunityReports(reportQuery));
      setError(null);
    } catch (err) {
      setError(errorMessage(err, "Failed to load reports."));
    }
  }, [reportQuery]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      try {
        const [ov, fb, ds, rp] = await Promise.all([
          getCommunityOverview(),
          listCommunityFeedback({ limit: 25 }),
          listCommunityDiscussions({ limit: 25 }),
          listCommunityReports({ status: "open", limit: 25 }),
        ]);
        if (!active) return;
        setOverview(ov);
        setFeedback(fb);
        setDiscussions(ds);
        setReports(rp);
        setError(null);
      } catch (err) {
        if (active) setError(errorMessage(err, "Failed to load community data."));
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== "feedback") return;
    let active = true;
    listCommunityFeedback(feedbackQuery)
      .then((result) => {
        if (!active) return;
        setFeedback(result);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Failed to load feedback."));
      });
    return () => {
      active = false;
    };
  }, [tab, feedbackQuery]);

  useEffect(() => {
    if (tab !== "discussions") return;
    let active = true;
    listCommunityDiscussions(discussionQuery)
      .then((result) => {
        if (!active) return;
        setDiscussions(result);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Failed to load discussions."));
      });
    return () => {
      active = false;
    };
  }, [tab, discussionQuery]);

  useEffect(() => {
    if (tab !== "reports") return;
    let active = true;
    listCommunityReports(reportQuery)
      .then((result) => {
        if (!active) return;
        setReports(result);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, "Failed to load reports."));
      });
    return () => {
      active = false;
    };
  }, [tab, reportQuery]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "feedback", label: "Feedback" },
    { id: "discussions", label: "Discussions" },
    { id: "reports", label: "Reports" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-foreground">Community</h1>
        <p className="mt-2 text-sm text-muted">
          Moderate project feedback, discussions, suggestions and reports.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2 border-b border-border" role="tablist" aria-label="Community sections">
        {tabs.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            onClick={() => setTab(entry.id)}
            className={`px-4 py-2.5 text-sm transition-colors ${
              tab === entry.id
                ? "border-b-2 border-accent text-accent"
                : "text-muted hover:text-foreground"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {loading && overview === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-surface/60" />
          ))}
        </div>
      ) : null}

      {tab === "overview" && overview ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Feedback total" value={overview.feedbackTotal} />
            <StatCard label="Pending review" value={overview.feedbackPending} />
            <StatCard label="Public discussions" value={overview.discussionsTotal} />
            <StatCard label="Pending discussions" value={overview.discussionsPending} />
            <StatCard label="Approved suggestions" value={overview.suggestionsApproved} />
            <StatCard label="Resolved issues" value={overview.resolvedFeedback} />
            <StatCard label="Open reports" value={overview.openReports} />
            <StatCard label="Appreciations" value={overview.appreciationsTotal} />
          </div>
          <div className="rounded-2xl border border-border bg-surface/70 p-5">
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Recent moderation activity
            </h2>
            {overview.recentActivity.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No activity yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {overview.recentActivity.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                    <span className="font-mono text-xs text-accent">{entry.action}</span>
                    <span className="text-muted">{entry.actor}</span>
                    {entry.projectSlug ? (
                      <span className="font-mono text-xs text-muted">{entry.projectSlug}</span>
                    ) : null}
                    <span className="text-xs text-muted">
                      {formatCommunityDate(entry.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}

      {tab === "feedback" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <FieldLabel>Moderation</FieldLabel>
              <select
                value={feedbackQuery.moderation ?? ""}
                onChange={(event) =>
                  setFeedbackQuery((current) => ({
                    ...current,
                    moderation: (event.target.value || undefined) as ModerationStatus | undefined,
                  }))
                }
                className={inputClass}
              >
                <option value="">All</option>
                {MODERATION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-56 flex-1">
              <FieldLabel>Search</FieldLabel>
              <input
                value={feedbackQuery.q ?? ""}
                onChange={(event) =>
                  setFeedbackQuery((current) => ({ ...current, q: event.target.value }))
                }
                className={inputClass}
                placeholder="Title, author or email"
              />
            </div>
          </div>
          {feedback?.items.length ? (
            feedback.items.map((item) => (
              <FeedbackRow key={item.id} item={item} onChanged={() => void loadFeedback()} />
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
              No feedback matches these filters.
            </p>
          )}
        </div>
      ) : null}

      {tab === "discussions" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <FieldLabel>Moderation</FieldLabel>
              <select
                value={discussionQuery.moderation ?? ""}
                onChange={(event) =>
                  setDiscussionQuery((current) => ({
                    ...current,
                    moderation: (event.target.value || undefined) as ModerationStatus | undefined,
                  }))
                }
                className={inputClass}
              >
                <option value="">All</option>
                {MODERATION_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-56 flex-1">
              <FieldLabel>Search</FieldLabel>
              <input
                value={discussionQuery.q ?? ""}
                onChange={(event) =>
                  setDiscussionQuery((current) => ({ ...current, q: event.target.value }))
                }
                className={inputClass}
                placeholder="Title or author"
              />
            </div>
          </div>
          {discussions?.items.length ? (
            discussions.items.map((item) => (
              <DiscussionRow
                key={item.id}
                discussion={item}
                onChanged={() => {
                  void loadDiscussions();
                  void loadOverview();
                }}
              />
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
              No discussions match these filters.
            </p>
          )}
        </div>
      ) : null}

      {tab === "reports" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <FieldLabel>Status</FieldLabel>
              <select
                value={reportQuery.status ?? ""}
                onChange={(event) =>
                  setReportQuery((current) => ({
                    ...current,
                    status: (event.target.value || undefined) as ReportStatus | undefined,
                  }))
                }
                className={inputClass}
              >
                <option value="">All</option>
                {REPORT_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Content type</FieldLabel>
              <select
                value={reportQuery.contentType ?? ""}
                onChange={(event) =>
                  setReportQuery((current) => ({
                    ...current,
                    contentType: (event.target.value || undefined) as ContentType | undefined,
                  }))
                }
                className={inputClass}
              >
                <option value="">All</option>
                {CONTENT_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {reports?.items.length ? (
            reports.items.map((item) => (
              <ReportRow key={item.id} report={item} onChanged={() => void loadReports()} />
            ))
          ) : (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted">
              No reports match these filters.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
