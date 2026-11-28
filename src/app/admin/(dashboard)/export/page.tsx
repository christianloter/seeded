"use client";

import { useEffect, useState } from "react";
import type { Article } from "@/lib/types";

export default function ExportPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/articles")
      .then((r) => r.json())
      .then((d) => setArticles(d.items || []));
  }, []);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function exportSelected(format: "markdown" | "docx") {
    if (!selected.length) {
      setMessage("Select at least one article.");
      return;
    }
    const res = await fetch("/api/admin/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format, article_ids: selected }),
    });
    if (!res.ok) {
      setMessage("Export failed");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      format === "markdown"
        ? "the-decrease-export.md"
        : "the-decrease-export.docx";
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`Exported ${selected.length} articles.`);
  }

  async function backup() {
    const res = await fetch("/api/admin/backup");
    if (!res.ok) {
      setMessage("Backup failed");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `the-decrease-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Full JSON backup downloaded.");
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="kicker">Export</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Manuscripts & backups
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-ink-muted">
          Export selected writing to Markdown or DOCX for manuscript editing.
          Download a full JSON backup anytime to preserve ownership and
          migration options.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => exportSelected("markdown")}>
          Export Markdown
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => exportSelected("docx")}
        >
          Export DOCX
        </button>
        <button type="button" className="btn btn-ghost" onClick={backup}>
          Full site backup (JSON)
        </button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}

      <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
        {articles.map((article) => (
          <li key={article.id} className="flex items-center gap-3 px-4 py-3">
            <input
              type="checkbox"
              checked={selected.includes(article.id)}
              onChange={() => toggle(article.id)}
            />
            <div>
              <p className="font-semibold">{article.title}</p>
              <p className="text-xs uppercase tracking-kicker text-ink-subtle">
                {article.content_type} · {article.status}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
