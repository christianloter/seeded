import type { Metadata } from "next";
import Link from "next/link";
import { searchSite } from "@/lib/content";
import { CONTENT_TYPE_LABELS } from "@/lib/types";
import { articlePath, formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search",
  description: "Search devotionals, Scripture studies, journal entries, and resources.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const results = await searchSite(q);
  const groups = [
    { key: "devotionals", label: "Devotionals", items: results.devotionals },
    { key: "scripture", label: "Scripture", items: results.scripture },
    { key: "journal", label: "Journal", items: results.journal },
    { key: "resources", label: "Resources", items: results.resources },
  ] as const;
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="mx-auto max-w-site px-[var(--site-pad)] py-14 md:py-20">
      <header className="max-w-2xl">
        <p className="kicker">Search</p>
        <h1 className="display mt-4 text-5xl">Find writing</h1>
        <form className="mt-8" action="/search" method="get">
          <label className="label" htmlFor="q">
            Query
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="q"
              name="q"
              className="input"
              defaultValue={q}
              placeholder="Title, Scripture, topic…"
              autoFocus
            />
            <button type="submit" className="btn shrink-0">
              Search
            </button>
          </div>
        </form>
      </header>

      <div className="mt-12">
        {q ? (
          <p className="kicker mb-8">
            {total} result{total === 1 ? "" : "s"} for “{q}”
          </p>
        ) : (
          <p className="text-ink-muted">Enter a word or phrase to search the archive.</p>
        )}

        <div className="space-y-14">
          {groups.map((group) =>
            group.items.length ? (
              <section key={group.key}>
                <h2 className="kicker mb-4">{group.label}</h2>
                <ul className="divide-y divide-rule border-y border-rule">
                  {group.items.map((item) => (
                    <li key={item.id} className="py-5">
                      <p className="kicker mb-2">
                        {CONTENT_TYPE_LABELS[item.content_type]}
                        {item.is_sample ? " · Sample" : ""}
                      </p>
                      <Link
                        href={articlePath(item.content_type, item.slug)}
                        className="text-xl font-bold tracking-tight hover:opacity-70"
                      >
                        {item.title}
                      </Link>
                      {item.primary_scripture ? (
                        <p className="mt-2 text-sm italic text-ink-muted">
                          {item.primary_scripture}
                        </p>
                      ) : null}
                      <p className="mt-2 text-xs uppercase tracking-kicker text-ink-subtle">
                        {item.published_at ? formatDate(item.published_at) : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
