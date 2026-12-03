"use client";

import { useEffect, useState } from "react";
import type {
  AdminProjectAnswer,
  AdminQuestionTemplate,
} from "@/types/admin";
import {
  ApiError,
  deleteProjectAnswer,
  listProjectAnswers,
  listQuestionTemplates,
  upsertProjectAnswer,
} from "@/lib/admin/client";
import { Field, SelectInput, TextArea, TextInput } from "./editor/fields";
import { useToast } from "./toast";

export function ProjectAnswersEditor({ slug }: { slug: string }) {
  const toast = useToast();
  const [templates, setTemplates] = useState<AdminQuestionTemplate[]>([]);
  const [answers, setAnswers] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const [published, existing] = await Promise.all([
          listQuestionTemplates("published"),
          listProjectAnswers(slug),
        ]);
        if (!active) return;
        setTemplates(published);
        setAnswers(
          new Map(existing.map((answer: AdminProjectAnswer) => [answer.templateKey, answer.value])),
        );
        setError(null);
      } catch (err) {
        if (active) {
          setError(err instanceof ApiError ? err.message : "Failed to load answers.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [slug]);

  const setValue = (key: string, value: string) => {
    setAnswers((current) => new Map(current).set(key, value));
    setSaved(false);
  };

  async function save() {
    setPending(true);
    setError(null);
    try {
      for (const template of templates) {
        const value = (answers.get(template.key) ?? "").trim();
        const hadAnswer = answers.has(template.key);
        if (value) {
          await upsertProjectAnswer(slug, template.key, value);
        } else if (hadAnswer) {
          await deleteProjectAnswer(slug, template.key).catch(() => undefined);
        }
      }
      const existing = await listProjectAnswers(slug);
      setAnswers(
        new Map(existing.map((answer) => [answer.templateKey, answer.value])),
      );
      setSaved(true);
      toast.success("Answers saved");
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Failed to save answers.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  if (loading) {
    return <p className="font-mono text-sm text-muted">Loading questions…</p>;
  }

  if (templates.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border px-6 py-8 text-center text-sm text-muted">
        No published question templates. Create them under Console → Questions.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {templates.map((template) => {
        const value = answers.get(template.key) ?? "";
        return (
          <Field key={template.key} label={`${template.label}${template.required ? " *" : ""}`} hint={template.prompt}>
            {template.inputType === "select" ? (
              <SelectInput
                value={value}
                onChange={(event) => setValue(template.key, event.target.value)}
                options={["", ...template.options]}
              />
            ) : template.inputType === "long-text" ? (
              <TextArea
                rows={4}
                value={value}
                onChange={(event) => setValue(template.key, event.target.value)}
              />
            ) : (
              <TextInput
                type={template.inputType === "url" ? "url" : "text"}
                value={value}
                onChange={(event) => setValue(template.key, event.target.value)}
              />
            )}
          </Field>
        );
      })}

      {error ? (
        <p role="alert" className="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => void save()}
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-background transition-opacity disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save answers"}
        </button>
        {saved ? <span className="text-sm text-accent">Answers saved</span> : null}
      </div>
    </div>
  );
}
