"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { RichTextEditor } from "./RichTextEditor";
import type { Article, Category, Series, Tag } from "@/lib/types";
import { BIBLE_BOOKS, CONTENT_TYPE_PATHS } from "@/lib/types";
import { slugify } from "@/lib/utils";

type Props = {
  article?: Article | null;
  tagIds?: string[];
  categories: Category[];
  tags: Tag[];
  series: Series[];
};

const empty = {
  content_type: "devotional" as const,
  title: "",
  slug: "",
  subtitle: "",
  excerpt: "",
  body_html: "",
  status: "draft" as const,
  published_at: "",
  scheduled_for: "",
  author_name: "",
  featured: false,
  category_id: "",
  series_id: "",
  primary_scripture: "",
  scripture_translation: "NKJV",
  supporting_scripture: "",
  biblical_context: "",
  personal_reflection: "",
  practical_application: "",
  reflection_questions: "",
  closing_prayer: "",
  testament: "" as "" | "old" | "new",
  bible_book: "",
  resource_type: "",
  seo_title: "",
  seo_description: "",
  is_sample: false,
};

export function ArticleEditor({
  article,
  tagIds = [],
  categories,
  tags,
  series,
}: Props) {
  const router = useRouter();
  const initial = useMemo(() => {
    if (!article) return { ...empty, selectedTags: [] as string[] };
    return {
      content_type: article.content_type,
      title: article.title,
      slug: article.slug,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      body_html: article.body_html,
      status: article.status,
      published_at: article.published_at
        ? article.published_at.slice(0, 16)
        : "",
      scheduled_for: article.scheduled_for
        ? article.scheduled_for.slice(0, 16)
        : "",
      author_name: article.author_name,
      featured: article.featured,
      category_id: article.category_id || "",
      series_id: article.series_id || "",
      primary_scripture: article.primary_scripture,
      scripture_translation: article.scripture_translation || "NKJV",
      supporting_scripture: article.supporting_scripture,
      biblical_context: article.biblical_context,
      personal_reflection: article.personal_reflection,
      practical_application: article.practical_application,
      reflection_questions: article.reflection_questions,
      closing_prayer: article.closing_prayer,
      testament: article.testament || "",
      bible_book: article.bible_book,
      resource_type: article.resource_type,
      seo_title: article.seo_title,
      seo_description: article.seo_description,
      is_sample: article.is_sample,
      selectedTags: tagIds,
    };
  }, [article, tagIds]);

  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function payload() {
    return {
      content_type: form.content_type,
      title: form.title,
      slug: form.slug || slugify(form.title),
      subtitle: form.subtitle,
      excerpt: form.excerpt,
      body_html: form.body_html,
      body_json: "",
      status: form.status,
      published_at: form.published_at
        ? new Date(form.published_at).toISOString()
        : null,
      scheduled_for: form.scheduled_for
        ? new Date(form.scheduled_for).toISOString()
        : null,
      author_name: form.author_name,
      featured: form.featured,
      category_id: form.category_id || null,
      series_id: form.series_id || null,
      primary_scripture: form.primary_scripture,
      scripture_translation: form.scripture_translation,
      supporting_scripture: form.supporting_scripture,
      biblical_context: form.biblical_context,
      personal_reflection: form.personal_reflection,
      practical_application: form.practical_application,
      reflection_questions: form.reflection_questions,
      closing_prayer: form.closing_prayer,
      testament: form.testament,
      bible_book: form.bible_book,
      resource_type: form.resource_type,
      seo_title: form.seo_title,
      seo_description: form.seo_description,
      tag_ids: form.selectedTags,
      is_sample: form.is_sample,
    };
  }

  async function save(nextStatus?: typeof form.status) {
    setSaving(true);
    setError("");
    setMessage("");
    const body = payload();
    if (nextStatus) body.status = nextStatus;
    const res = await fetch(
      article ? `/api/admin/articles/${article.id}` : "/api/admin/articles",
      {
        method: article ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Save failed");
      return;
    }
    const data = await res.json();
    setMessage(nextStatus === "published" ? "Published." : "Saved.");
    if (!article) {
      router.push(`/admin/articles/${data.article.id}`);
      router.refresh();
    } else {
      setForm((prev) => ({ ...prev, status: data.article.status, slug: data.article.slug }));
      router.refresh();
    }
  }

  async function remove() {
    if (!article) return;
    if (!confirm("Delete this article permanently?")) return;
    await fetch(`/api/admin/articles/${article.id}`, { method: "DELETE" });
    router.push("/admin/articles");
    router.refresh();
  }

  async function duplicate() {
    if (!article) return;
    const res = await fetch(
      `/api/admin/articles/${article.id}?action=duplicate`,
      { method: "POST" },
    );
    const data = await res.json();
    if (data.article?.id) router.push(`/admin/articles/${data.article.id}`);
  }

  const previewPath = article
    ? `/${CONTENT_TYPE_PATHS[form.content_type]}/${form.slug}`
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">{article ? "Edit" : "New"}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            {form.title || "Untitled article"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => save("draft")}>
            Save draft
          </button>
          <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => save("scheduled")}>
            Schedule
          </button>
          <button type="button" className="btn" disabled={saving} onClick={() => save("published")}>
            Publish
          </button>
        </div>
      </div>

      {message ? <p className="text-sm text-ink">{message}</p> : null}
      {error ? <p className="text-sm text-ink">{error}</p> : null}

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <div>
            <label className="label" htmlFor="title">Title</label>
            <input
              id="title"
              className="input text-xl font-semibold"
              value={form.title}
              onChange={(e) => {
                const title = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  title,
                  slug: article ? prev.slug : slugify(title),
                }));
              }}
            />
          </div>
          <div>
            <label className="label" htmlFor="subtitle">Subtitle</label>
            <input
              id="subtitle"
              className="input"
              value={form.subtitle}
              onChange={(e) => set("subtitle", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="primary_scripture">Primary Scripture</label>
            <textarea
              id="primary_scripture"
              className="textarea min-h-[5rem]"
              value={form.primary_scripture}
              onChange={(e) => set("primary_scripture", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Body</label>
            <RichTextEditor
              value={form.body_html}
              onChange={(html) => set("body_html", html)}
            />
          </div>

          <details className="border border-rule bg-paper-elevated p-4" open>
            <summary className="kicker cursor-pointer">Optional sections</summary>
            <div className="mt-4 space-y-4">
              {(
                [
                  ["supporting_scripture", "Supporting Scripture"],
                  ["biblical_context", "Biblical Context"],
                  ["personal_reflection", "Personal Reflection"],
                  ["practical_application", "Practical Application"],
                  ["reflection_questions", "Reflection Questions (one per line)"],
                  ["closing_prayer", "Closing Prayer"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="label" htmlFor={key}>{label}</label>
                  <textarea
                    id={key}
                    className="textarea"
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </details>
        </div>

        <aside className="space-y-4 border border-rule bg-paper-elevated p-4 h-fit">
          <div>
            <label className="label" htmlFor="content_type">Type</label>
            <select
              id="content_type"
              className="select"
              value={form.content_type}
              onChange={(e) =>
                set("content_type", e.target.value as typeof form.content_type)
              }
            >
              <option value="devotional">Devotional</option>
              <option value="scripture">Scripture</option>
              <option value="journal">Journal</option>
              <option value="resource">Resource</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select
              id="status"
              className="select"
              value={form.status}
              onChange={(e) =>
                set("status", e.target.value as typeof form.status)
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="slug">Slug</label>
            <input
              id="slug"
              className="input"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="excerpt">Excerpt</label>
            <textarea
              id="excerpt"
              className="textarea min-h-[5rem]"
              value={form.excerpt}
              onChange={(e) => set("excerpt", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="author_name">Author byline</label>
            <input
              id="author_name"
              className="input"
              value={form.author_name}
              onChange={(e) => set("author_name", e.target.value)}
              placeholder="Optional; keep brief"
            />
          </div>
          <div>
            <label className="label" htmlFor="translation">Translation</label>
            <input
              id="translation"
              className="input"
              value={form.scripture_translation}
              onChange={(e) => set("scripture_translation", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="testament">Testament</label>
            <select
              id="testament"
              className="select"
              value={form.testament}
              onChange={(e) =>
                set("testament", e.target.value as typeof form.testament)
              }
            >
              <option value="">—</option>
              <option value="old">Old</option>
              <option value="new">New</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="bible_book">Biblical book</label>
            <select
              id="bible_book"
              className="select"
              value={form.bible_book}
              onChange={(e) => set("bible_book", e.target.value)}
            >
              <option value="">—</option>
              <optgroup label="Old Testament">
                {BIBLE_BOOKS.old.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </optgroup>
              <optgroup label="New Testament">
                {BIBLE_BOOKS.new.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select
              id="category"
              className="select"
              value={form.category_id}
              onChange={(e) => set("category_id", e.target.value)}
            >
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="series">Series</label>
            <select
              id="series"
              className="select"
              value={form.series_id}
              onChange={(e) => set("series_id", e.target.value)}
            >
              <option value="">—</option>
              {series.map((s) => (
                <option key={s.id} value={s.id}>{s.title}</option>
              ))}
            </select>
          </div>
          <div>
            <p className="label">Tags</p>
            <div className="max-h-40 space-y-2 overflow-auto border border-rule p-2">
              {tags.map((tag) => {
                const checked = form.selectedTags.includes(tag.id);
                return (
                  <label key={tag.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setForm((prev) => ({
                          ...prev,
                          selectedTags: checked
                            ? prev.selectedTags.filter((id) => id !== tag.id)
                            : [...prev.selectedTags, tag.id],
                        }));
                      }}
                    />
                    {tag.name}
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="published_at">Publish date</label>
            <input
              id="published_at"
              type="datetime-local"
              className="input"
              value={form.published_at}
              onChange={(e) => set("published_at", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="scheduled_for">Schedule for</label>
            <input
              id="scheduled_for"
              type="datetime-local"
              className="input"
              value={form.scheduled_for}
              onChange={(e) => set("scheduled_for", e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => set("featured", e.target.checked)}
            />
            Featured
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_sample}
              onChange={(e) => set("is_sample", e.target.checked)}
            />
            Mark as sample content
          </label>
          {form.content_type === "resource" ? (
            <div>
              <label className="label" htmlFor="resource_type">Resource type</label>
              <input
                id="resource_type"
                className="input"
                value={form.resource_type}
                onChange={(e) => set("resource_type", e.target.value)}
                placeholder="reading-plan, pdf, guide…"
              />
            </div>
          ) : null}
          <div>
            <label className="label" htmlFor="seo_title">SEO title</label>
            <input
              id="seo_title"
              className="input"
              value={form.seo_title}
              onChange={(e) => set("seo_title", e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="seo_description">SEO description</label>
            <textarea
              id="seo_description"
              className="textarea min-h-[5rem]"
              value={form.seo_description}
              onChange={(e) => set("seo_description", e.target.value)}
            />
          </div>
          {previewPath && form.status === "published" ? (
            <a href={previewPath} className="btn btn-ghost w-full" target="_blank" rel="noreferrer">
              View live
            </a>
          ) : null}
          {article ? (
            <div className="flex flex-col gap-2 border-t border-rule pt-4">
              <button type="button" className="btn btn-ghost" onClick={duplicate}>
                Duplicate
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => save("archived")}>
                Archive
              </button>
              <button type="button" className="btn btn-ghost" onClick={remove}>
                Delete
              </button>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
