"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { Category, Series, Tag } from "@/lib/types";
import { BIBLE_BOOKS } from "@/lib/types";

export function ArchiveFilters({
  basePath,
  categories,
  tags,
  series,
  showBibleFilters = false,
}: {
  basePath: string;
  categories: Category[];
  tags: Tag[];
  series: Series[];
  showBibleFilters?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (!value) next.delete(key);
    else next.set(key, value);
    next.delete("page");
    startTransition(() => {
      router.push(`${basePath}?${next.toString()}`);
    });
  }

  return (
    <form
      className="grid gap-4 border border-rule bg-paper-elevated/60 p-5 md:grid-cols-2 lg:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const q = String(fd.get("q") || "");
        update("q", q);
      }}
    >
      <div className="lg:col-span-2">
        <label className="label" htmlFor="archive-q">
          Search
        </label>
        <input
          id="archive-q"
          name="q"
          className="input"
          defaultValue={params.get("q") ?? ""}
          placeholder="Title, content, or Scripture"
        />
      </div>
      <div>
        <label className="label" htmlFor="archive-topic">
          Topic
        </label>
        <select
          id="archive-topic"
          className="select"
          value={params.get("topic") ?? ""}
          onChange={(e) => update("topic", e.target.value)}
        >
          <option value="">All topics</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="archive-tag">
          Tag
        </label>
        <select
          id="archive-tag"
          className="select"
          value={params.get("tag") ?? ""}
          onChange={(e) => update("tag", e.target.value)}
        >
          <option value="">All tags</option>
          {tags.map((t) => (
            <option key={t.id} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="archive-series">
          Series
        </label>
        <select
          id="archive-series"
          className="select"
          value={params.get("series") ?? ""}
          onChange={(e) => update("series", e.target.value)}
        >
          <option value="">All series</option>
          {series.map((s) => (
            <option key={s.id} value={s.slug}>
              {s.title}
            </option>
          ))}
        </select>
      </div>
      {showBibleFilters ? (
        <>
          <div>
            <label className="label" htmlFor="archive-testament">
              Testament
            </label>
            <select
              id="archive-testament"
              className="select"
              value={params.get("testament") ?? ""}
              onChange={(e) => update("testament", e.target.value)}
            >
              <option value="">All</option>
              <option value="old">Old Testament</option>
              <option value="new">New Testament</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="archive-book">
              Biblical book
            </label>
            <select
              id="archive-book"
              className="select"
              value={params.get("book") ?? ""}
              onChange={(e) => update("book", e.target.value)}
            >
              <option value="">All books</option>
              <optgroup label="Old Testament">
                {BIBLE_BOOKS.old.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </optgroup>
              <optgroup label="New Testament">
                {BIBLE_BOOKS.new.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </>
      ) : null}
      <div className="flex items-end gap-3 lg:col-span-2">
        <button type="submit" className="btn">
          {pending ? "Filtering…" : "Apply"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => startTransition(() => router.push(basePath))}
        >
          Clear
        </button>
      </div>
    </form>
  );
}
