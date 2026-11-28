"use client";

import { useEffect, useState } from "react";
import type { Media } from "@/lib/types";

export default function AdminMediaPage() {
  const [items, setItems] = useState<Media[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    const res = await fetch("/api/admin/media");
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    setUploading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "Upload failed");
      return;
    }
    setMessage("Uploaded.");
    await load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this file?")) return;
    await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="kicker">Media</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Library</h1>
        <p className="mt-3 max-w-2xl text-sm text-ink-muted">
          Upload images and PDFs. Files are stored in your database so they remain
          exportable with site backups.
        </p>
      </header>

      <label className="btn w-fit cursor-pointer">
        {uploading ? "Uploading…" : "Upload file"}
        <input type="file" className="hidden" onChange={onUpload} />
      </label>
      {message ? <p className="text-sm">{message}</p> : null}

      <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 px-4 py-4"
          >
            <div>
              <p className="font-semibold">{item.original_name}</p>
              <p className="mt-1 text-xs text-ink-subtle">
                {item.mime_type} · {Math.round(item.size_bytes / 1024)} KB ·{" "}
                <a
                  href={`/api/media/${item.id}`}
                  className="underline underline-offset-2"
                  target="_blank"
                  rel="noreferrer"
                >
                  /api/media/{item.id}
                </a>
              </p>
            </div>
            <button
              type="button"
              className="kicker text-ink-muted hover:text-ink"
              onClick={() => remove(item.id)}
            >
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="px-4 py-8 text-sm text-ink-muted">No media yet.</li>
        ) : null}
      </ul>
    </div>
  );
}
