"use client";

import { useState } from "react";

export function ShareActions({
  title,
  scripture,
}: {
  title: string;
  scripture?: string;
}) {
  const [message, setMessage] = useState("");

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(label);
      setTimeout(() => setMessage(""), 2000);
    } catch {
      setMessage("Unable to copy");
      setTimeout(() => setMessage(""), 2000);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 border-y border-rule py-4">
      <p className="kicker mr-2">Share</p>
      <button
        type="button"
        className="text-[0.7rem] font-semibold uppercase tracking-kicker text-ink-muted hover:text-ink"
        onClick={() => copy(window.location.href, "Link copied")}
      >
        Copy link
      </button>
      {scripture ? (
        <button
          type="button"
          className="text-[0.7rem] font-semibold uppercase tracking-kicker text-ink-muted hover:text-ink"
          onClick={() => copy(scripture, "Scripture copied")}
        >
          Copy Scripture
        </button>
      ) : null}
      <button
        type="button"
        className="text-[0.7rem] font-semibold uppercase tracking-kicker text-ink-muted hover:text-ink"
        onClick={() => {
          const url = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(window.location.href)}`;
          window.location.href = url;
        }}
      >
        Email
      </button>
      {message ? (
        <span className="text-xs text-ink-subtle" aria-live="polite">
          {message}
        </span>
      ) : null}
    </div>
  );
}
