"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics/client";

export function CodeBlock({
  code,
  language,
  caption,
  projectSlug,
}: {
  code: string;
  language?: string | undefined;
  caption?: string | undefined;
  projectSlug?: string | undefined;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    trackEvent({
      eventType: "docs_code_copied",
      ...(projectSlug ? { projectSlug } : {}),
      metadata: { section: "docs", context: language ?? "code" },
    });
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-background">
      <figcaption className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
          {language ?? "code"}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="rounded-full border border-border px-3 py-1 font-mono text-xs text-muted transition-colors hover:border-accent hover:text-accent"
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-4 text-sm leading-7 text-foreground">
        <code>{code}</code>
      </pre>
      {caption ? (
        <p className="border-t border-border px-4 py-2 text-sm text-muted">
          {caption}
        </p>
      ) : null}
    </figure>
  );
}
