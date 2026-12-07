"use client";

import { useState } from "react";

export function HeadingAnchor({ id, text }: { id: string; text: string }) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard unavailable — the anchor still works via the hash link.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span className="group/anchor inline-flex items-baseline gap-2">
      <a
        href={`#${id}`}
        aria-label={`Link to section: ${text}`}
        className="text-muted opacity-0 transition-opacity hover:text-accent focus:opacity-100 group-hover/anchor:opacity-100"
      >
        #
      </a>
      <button
        type="button"
        onClick={() => void copyLink()}
        aria-label={copied ? "Heading link copied" : "Copy heading link"}
        title={copied ? "Copied" : "Copy link to this heading"}
        className="font-mono text-xs text-muted opacity-0 transition-opacity hover:text-accent focus:opacity-100 group-hover/anchor:opacity-100"
      >
        {copied ? "copied" : "link"}
      </button>
    </span>
  );
}
