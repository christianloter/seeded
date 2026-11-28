"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Article, Collection, CollectionChapter } from "@/lib/types";

type ItemDraft = {
  article_id: string;
  chapter_id: string | null;
  sort_order: number;
  article_title?: string;
};

export default function CollectionEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [title, setTitle] = useState("");
  const [introduction, setIntroduction] = useState("");
  const [status, setStatus] = useState("draft");
  const [chapters, setChapters] = useState<
    Array<CollectionChapter & { id: string }>
  >([]);
  const [items, setItems] = useState<ItemDraft[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      const [colRes, artRes] = await Promise.all([
        fetch(`/api/admin/collections/${id}`),
        fetch("/api/admin/articles?status=published"),
      ]);
      const col = await colRes.json();
      const arts = await artRes.json();
      setCollection(col.collection);
      setTitle(col.collection.title);
      setIntroduction(col.collection.introduction || "");
      setStatus(col.collection.status);
      setChapters(col.chapters || []);
      setItems(
        (col.items || []).map(
          (item: {
            article_id: string;
            chapter_id: string | null;
            sort_order: number;
            article_title?: string;
          }) => ({
            article_id: item.article_id,
            chapter_id: item.chapter_id,
            sort_order: item.sort_order,
            article_title: item.article_title,
          }),
        ),
      );
      setArticles(arts.items || []);
    }
    load();
  }, [id]);

  function moveItem(index: number, dir: -1 | 1) {
    const next = [...items];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setItems(next.map((item, i) => ({ ...item, sort_order: i })));
  }

  async function save() {
    const res = await fetch(`/api/admin/collections/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        introduction,
        status,
        chapters: chapters.map((c, i) => ({
          id: c.id,
          title: c.title,
          introduction: c.introduction,
          sort_order: i,
        })),
        items: items.map((item, i) => ({
          article_id: item.article_id,
          chapter_id: item.chapter_id,
          sort_order: i,
        })),
      }),
    });
    setMessage(res.ok ? "Saved." : "Save failed.");
  }

  async function exportFormat(format: "markdown" | "docx") {
    const res = await fetch("/api/admin/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format, collection_id: id }),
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
        ? `${collection?.slug || "collection"}.md`
        : `${collection?.slug || "collection"}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!collection) {
    return <p className="text-sm text-ink-muted">Loading collection…</p>;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="kicker">Collection</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={save}>
            Save
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => exportFormat("markdown")}
          >
            Export MD
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => exportFormat("docx")}
          >
            Export DOCX
          </button>
        </div>
      </header>
      {message ? <p className="text-sm">{message}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input
            id="title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select
            id="status"
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="intro">Introduction</label>
        <textarea
          id="intro"
          className="textarea"
          value={introduction}
          onChange={(e) => setIntroduction(e.target.value)}
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Chapters</h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() =>
              setChapters((prev) => [
                ...prev,
                {
                  id: `tmp-${Date.now()}`,
                  collection_id: id,
                  title: `Chapter ${prev.length + 1}`,
                  introduction: "",
                  sort_order: prev.length,
                },
              ])
            }
          >
            Add chapter
          </button>
        </div>
        <ul className="space-y-3">
          {chapters.map((chapter, index) => (
            <li key={chapter.id} className="border border-rule bg-paper-elevated p-4">
              <input
                className="input"
                value={chapter.title}
                onChange={(e) => {
                  const next = [...chapters];
                  next[index] = { ...chapter, title: e.target.value };
                  setChapters(next);
                }}
              />
              <textarea
                className="textarea mt-3 min-h-[4rem]"
                placeholder="Chapter introduction"
                value={chapter.introduction}
                onChange={(e) => {
                  const next = [...chapters];
                  next[index] = { ...chapter, introduction: e.target.value };
                  setChapters(next);
                }}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Selected writing</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            className="select"
            value={selectedArticle}
            onChange={(e) => setSelectedArticle(e.target.value)}
          >
            <option value="">Select article…</option>
            {articles.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!selectedArticle) return;
              if (items.some((i) => i.article_id === selectedArticle)) return;
              const article = articles.find((a) => a.id === selectedArticle);
              setItems((prev) => [
                ...prev,
                {
                  article_id: selectedArticle,
                  chapter_id: chapters[0]?.id ?? null,
                  sort_order: prev.length,
                  article_title: article?.title,
                },
              ]);
              setSelectedArticle("");
            }}
          >
            Add
          </button>
        </div>
        <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
          {items.map((item, index) => (
            <li
              key={`${item.article_id}-${index}`}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="font-semibold">
                  {item.article_title || item.article_id}
                </p>
                <select
                  className="select mt-2 max-w-xs"
                  value={item.chapter_id || ""}
                  onChange={(e) => {
                    const next = [...items];
                    next[index] = {
                      ...item,
                      chapter_id: e.target.value || null,
                    };
                    setItems(next);
                  }}
                >
                  <option value="">No chapter</option>
                  {chapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="kicker"
                  onClick={() => moveItem(index, -1)}
                >
                  Up
                </button>
                <button
                  type="button"
                  className="kicker"
                  onClick={() => moveItem(index, 1)}
                >
                  Down
                </button>
                <button
                  type="button"
                  className="kicker text-ink-subtle"
                  onClick={() =>
                    setItems((prev) => prev.filter((_, i) => i !== index))
                  }
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <button
        type="button"
        className="btn btn-ghost"
        onClick={async () => {
          if (!confirm("Delete collection?")) return;
          await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
          router.push("/admin/collections");
        }}
      >
        Delete collection
      </button>
    </div>
  );
}
