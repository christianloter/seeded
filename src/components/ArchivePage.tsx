import { Suspense } from "react";
import { ArticleCard } from "@/components/ArticleCard";
import { ArchiveFilters } from "@/components/ArchiveFilters";
import { Pagination } from "@/components/Pagination";
import {
  listCategories,
  listPublishedArticles,
  listSeries,
  listTags,
} from "@/lib/content";
import type { ContentType } from "@/lib/types";

export async function ArchivePage({
  contentType,
  title,
  description,
  basePath,
  showBibleFilters = false,
  searchParams,
}: {
  contentType: ContentType;
  title: string;
  description: string;
  basePath: string;
  showBibleFilters?: boolean;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const topic = typeof sp.topic === "string" ? sp.topic : undefined;
  const tag = typeof sp.tag === "string" ? sp.tag : undefined;
  const series = typeof sp.series === "string" ? sp.series : undefined;
  const book = typeof sp.book === "string" ? sp.book : undefined;
  const testament = typeof sp.testament === "string" ? sp.testament : undefined;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const perPage = 10;

  const [categories, tags, seriesList, featured, listing] = await Promise.all([
    listCategories(contentType),
    listTags(),
    listSeries(contentType),
    listPublishedArticles({ contentType, featured: true, limit: 1 }),
    listPublishedArticles({
      contentType,
      q,
      categorySlug: topic,
      tagSlug: tag,
      seriesSlug: series,
      bibleBook: book,
      testament,
      limit: perPage,
      offset: (page - 1) * perPage,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(listing.total / perPage));
  const featuredItem = !q && !topic && !tag && !series && !book && page === 1
    ? featured.items[0]
    : undefined;

  return (
    <div className="mx-auto max-w-site px-[var(--site-pad)] py-14 md:py-20">
      <header className="max-w-3xl">
        <p className="kicker">Archive</p>
        <h1 className="display mt-4 text-5xl md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-muted">
          {description}
        </p>
      </header>

      <div className="mt-12">
        <Suspense fallback={<div className="h-40 border border-rule" />}>
          <ArchiveFilters
            basePath={basePath}
            categories={categories}
            tags={tags}
            series={seriesList}
            showBibleFilters={showBibleFilters}
          />
        </Suspense>
      </div>

      {featuredItem ? (
        <div className="mt-4">
          <ArticleCard article={featuredItem} featured />
        </div>
      ) : null}

      <section className="mt-4">
        <div className="mb-2 flex items-end justify-between">
          <p className="kicker">
            {listing.total} {listing.total === 1 ? "entry" : "entries"}
          </p>
        </div>
        <div className="grid gap-2 md:grid-cols-2 md:gap-x-12">
          {listing.items
            .filter((item) => item.id !== featuredItem?.id)
            .map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
        </div>
        {listing.items.length === 0 ? (
          <p className="border-t border-rule py-12 text-ink-muted">
            No published writing matches these filters yet.
          </p>
        ) : null}
        <Pagination
          basePath={basePath}
          page={page}
          totalPages={totalPages}
          searchParams={{
            q,
            topic,
            tag,
            series,
            book,
            testament,
          }}
        />
      </section>
    </div>
  );
}
