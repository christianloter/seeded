"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Collection } from "@/lib/types";

export default function CollectionsPage() {
  const [items, setItems] = useState<Collection[]>([]);
  const [title, setTitle] = useState("");

  async function load() {
    const res = await fetch("/api/admin/collections");
    const data = await res.json();
    setItems(data.items || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const data = await res.json();
    setTitle("");
    if (data.id) {
      window.location.href = `/admin/collections/${data.id}`;
      return;
    }
    await load();
  }

  return (
    <div className="space-y-8">
      <header>
        <p className="kicker">Collections</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Book development
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-ink-muted">
          Select devotionals into collections, organize chapters, and export
          Markdown or DOCX manuscripts without copy-pasting years of writing.
        </p>
      </header>

      <form onSubmit={create} className="flex flex-col gap-3 sm:flex-row">
        <input
          className="input"
          placeholder="Collection title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <button type="submit" className="btn shrink-0">
          Create collection
        </button>
      </form>

      <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between px-4 py-4">
            <div>
              <p className="kicker mb-1">{item.status}</p>
              <Link
                href={`/admin/collections/${item.id}`}
                className="font-semibold hover:opacity-70"
              >
                {item.title}
              </Link>
            </div>
            <Link href={`/admin/collections/${item.id}`} className="kicker">
              Edit
            </Link>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="px-4 py-8 text-sm text-ink-muted">
            No collections yet.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
