"use client";

import { useEffect, useState, type FormEvent } from "react";
import type {
  AdminQuestionTemplate,
  AdminQuestionTemplatePatch,
  AdminQuestionTemplateWrite,
  QuestionInputType,
  QuestionTemplateStatus,
} from "@/types/admin";
import {
  ADMIN_QUESTION_INPUT_TYPES,
  ADMIN_QUESTION_STATUSES,
} from "@/types/admin";
import {
  ApiError,
  createQuestionTemplate,
  deleteQuestionTemplate,
  listQuestionTemplates,
  updateQuestionTemplate,
} from "@/lib/admin/client";
import {
  CheckboxField,
  Field,
  SelectInput,
  TextArea,
  TextInput,
} from "@/components/admin/editor/fields";
import { useToast } from "@/components/admin/toast";

interface TemplateFormState {
  key: string;
  label: string;
  prompt: string;
  inputType: QuestionInputType;
  optionsText: string;
  required: boolean;
  status: QuestionTemplateStatus;
}

const emptyForm: TemplateFormState = {
  key: "",
  label: "",
  prompt: "",
  inputType: "short-text",
  optionsText: "",
  required: false,
  status: "draft",
};

function toFormState(template: AdminQuestionTemplate): TemplateFormState {
  return {
    key: template.key,
    label: template.label,
    prompt: template.prompt,
    inputType: template.inputType,
    optionsText: template.options.join("\n"),
    required: template.required,
    status: template.status,
  };
}

function parseOptions(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const statusTone: Record<QuestionTemplateStatus, "accent" | "muted" | "warn"> = {
  published: "accent",
  draft: "muted",
  archived: "warn",
};

export default function QuestionsPage() {
  const toast = useToast();
  const [templates, setTemplates] = useState<AdminQuestionTemplate[]>([]);
  const [statusFilter, setStatusFilter] = useState<QuestionTemplateStatus | "all">("all");
  const [form, setForm] = useState<TemplateFormState>(emptyForm);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const load = async (status?: QuestionTemplateStatus) => {
    try {
      const items = await listQuestionTemplates(status);
      setTemplates(items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load questions.");
    }
  };

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const items = await listQuestionTemplates(
          statusFilter === "all" ? undefined : statusFilter,
        );
        if (active) {
          setTemplates(items);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load questions.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const reload = () => load(statusFilter === "all" ? undefined : statusFilter);

  const set = <K extends keyof TemplateFormState>(key: K, value: TemplateFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  function startCreate() {
    setForm(emptyForm);
    setEditingKey(null);
  }

  function startEdit(template: AdminQuestionTemplate) {
    setForm(toFormState(template));
    setEditingKey(template.key);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const options = parseOptions(form.optionsText);
      if (editingKey) {
        const patch: AdminQuestionTemplatePatch = {
          label: form.label.trim(),
          prompt: form.prompt.trim(),
          inputType: form.inputType,
          options,
          required: form.required,
          status: form.status,
        };
        await updateQuestionTemplate(editingKey, patch);
      } else {
        const write: AdminQuestionTemplateWrite = {
          key: form.key.trim(),
          label: form.label.trim(),
          prompt: form.prompt.trim(),
          inputType: form.inputType,
          options,
          required: form.required,
          status: form.status,
        };
        await createQuestionTemplate(write);
      }
      toast.success(editingKey ? "Question updated" : "Question created");
      startCreate();
      await reload();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to save the question.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  async function onDelete(key: string) {
    setPending(true);
    setError(null);
    try {
      await deleteQuestionTemplate(key);
      setConfirmDeleteKey(null);
      toast.success("Question deleted");
      await reload();
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to delete the question.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl text-foreground">Question templates</h1>
        <p className="mt-1 text-sm text-muted">
          Reusable prompts admins can answer per project. Published templates appear on
          public project pages.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-xl text-foreground">
          {editingKey ? `Edit “${editingKey}”` : "New question"}
        </h2>
        <form onSubmit={onSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field
            label="Key"
            hint="Lowercase slug, e.g. biggest-challenge. Immutable once created."
          >
            <TextInput
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              value={form.key}
              onChange={(e) => set("key", e.target.value)}
              placeholder="question-key"
              disabled={editingKey !== null}
            />
          </Field>
          <Field label="Label">
            <TextInput
              required
              value={form.label}
              onChange={(e) => set("label", e.target.value)}
              placeholder="Short label"
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Prompt">
              <TextArea
                required
                rows={2}
                value={form.prompt}
                onChange={(e) => set("prompt", e.target.value)}
                placeholder="The question shown to admins"
              />
            </Field>
          </div>
          <Field label="Input type">
            <SelectInput
              value={form.inputType}
              onChange={(e) => set("inputType", e.target.value as QuestionInputType)}
              options={ADMIN_QUESTION_INPUT_TYPES}
            />
          </Field>
          <Field label="Status">
            <SelectInput
              value={form.status}
              onChange={(e) => set("status", e.target.value as QuestionTemplateStatus)}
              options={ADMIN_QUESTION_STATUSES}
            />
          </Field>
          {form.inputType === "select" ? (
            <div className="sm:col-span-2">
              <Field label="Options" hint="One option per line.">
                <TextArea
                  required
                  rows={4}
                  value={form.optionsText}
                  onChange={(e) => set("optionsText", e.target.value)}
                  placeholder={"Option A\nOption B\nOption C"}
                />
              </Field>
            </div>
          ) : null}
          <div className="flex items-end gap-6 sm:col-span-2">
            <CheckboxField
              label="Required answer"
              checked={form.required}
              onChange={(e) => set("required", e.target.checked)}
            />
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-opacity disabled:opacity-50"
            >
              {pending ? "Saving…" : editingKey ? "Save changes" : "Create question"}
            </button>
            {editingKey ? (
              <button
                type="button"
                onClick={startCreate}
                className="text-sm text-muted transition-colors hover:text-accent"
              >
                Cancel edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      {error ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <section>
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-xl text-foreground">All questions</h2>
          <SelectInput
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as QuestionTemplateStatus | "all")
            }
            options={["all", ...ADMIN_QUESTION_STATUSES]}
            className="w-40"
            aria-label="Filter by status"
          />
        </div>

        {loading ? (
          <p className="mt-4 font-mono text-sm text-muted">Loading questions…</p>
        ) : templates.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted">
            No question templates yet.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {templates.map((template) => (
              <li
                key={template.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg text-foreground">{template.label}</h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                        statusTone[template.status] === "accent"
                          ? "border-accent/40 text-accent"
                          : statusTone[template.status] === "warn"
                            ? "border-amber-300/40 text-amber-200"
                            : "border-border text-muted"
                      }`}
                    >
                      {template.status}
                    </span>
                    <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted">
                      {template.inputType}
                    </span>
                    {template.required ? (
                      <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted">
                        required
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-sm text-muted">{template.prompt}</p>
                  <p className="mt-0.5 font-mono text-xs text-muted/70">
                    {template.key} · v{template.version}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(template)}
                    className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Edit
                  </button>
                  {confirmDeleteKey === template.key ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => void onDelete(template.key)}
                      className="rounded-full border border-red-400/50 px-3 py-1.5 text-xs text-red-200 transition-colors hover:bg-red-400/10 disabled:opacity-50"
                    >
                      Confirm
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteKey(template.key)}
                      className="rounded-full border border-border px-3 py-1.5 text-xs text-muted transition-colors hover:border-red-400/50 hover:text-red-200"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
