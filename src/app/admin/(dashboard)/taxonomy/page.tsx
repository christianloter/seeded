"use client";

import { useEffect, useState } from "react";
import type { Category, Series, Tag } from "@/lib/types";

export default function TaxonomyPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"category" | "tag" | "series">("category");
  const [contentType, setContentType] = useState("all");

  async function load() {
    const res = await fetch("/api/admin/taxonomy");
    const data = await res.json();
    setCategories(data.categories || []);
    setTags(data.tags || []);
    setSeries(data.series || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name,
        content_type: contentType,
      }),
    });
    setName("");
    await load();
  }

  async function remove(k: string, id: string) {
    if (!confirm("Delete?")) return;
    await fetch(`/api/admin/taxonomy?kind=${k}&id=${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-10">
      <header>
        <p className="kicker">Taxonomy</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">
          Categories, tags & series
        </h1>
      </header>

      <form
        onSubmit={create}
        className="grid gap-3 border border-rule bg-paper-elevated p-4 md:grid-cols-4"
      >
        <select
          className="select"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
        >
          <option value="category">Category</option>
          <option value="tag">Tag</option>
          <option value="series">Series</option>
        </select>
        <input
          className="input md:col-span-2"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <select
          className="select"
          value={contentType}
          onChange={(e) => setContentType(e.target.value)}
        >
          <option value="all">All types</option>
          <option value="devotional">Devotional</option>
          <option value="scripture">Scripture</option>
          <option value="journal">Journal</option>
          <option value="resource">Resource</option>
        </select>
        <button type="submit" className="btn md:col-span-4 md:w-fit">
          Add
        </button>
      </form>

      <div className="grid gap-8 lg:grid-cols-3">
        <TaxonomyList
          title="Categories"
          items={categories.map((c) => ({ id: c.id, label: c.name }))}
          onDelete={(id) => remove("category", id)}
        />
        <TaxonomyList
          title="Tags"
          items={tags.map((t) => ({ id: t.id, label: t.name }))}
          onDelete={(id) => remove("tag", id)}
        />
        <TaxonomyList
          title="Series"
          items={series.map((s) => ({ id: s.id, label: s.title }))}
          onDelete={(id) => remove("series", id)}
        />
      </div>
    </div>
  );
}

function TaxonomyList({
  title,
  items,
  onDelete,
}: {
  title: string;
  items: { id: string; label: string }[];
  onDelete: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="kicker mb-3">{title}</h2>
      <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between px-3 py-3 text-sm"
          >
            <span>{item.label}</span>
            <button
              type="button"
              className="text-xs uppercase tracking-kicker text-ink-subtle"
              onClick={() => onDelete(item.id)}
            >
              Delete
            </button>
          </li>
        ))}
        {items.length === 0 ? (
          <li className="px-3 py-4 text-sm text-ink-muted">None yet.</li>
        ) : null}
      </ul>
    </section>
  );
}
