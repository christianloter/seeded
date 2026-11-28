import Link from "next/link";
import type { Article } from "@/lib/types";
import { CONTENT_TYPE_LABELS } from "@/lib/types";
import { articlePath, formatDate, truncate } from "@/lib/utils";

export function ArticleCard({
  article,
  featured = false,
}: {
  article: Article;
  featured?: boolean;
}) {
  const href = articlePath(article.content_type, article.slug);

  if (featured) {
    return (
      <article className="grid gap-8 border-t border-rule py-12 md:grid-cols-[1.1fr_0.9fr] md:gap-14">
        <div className="space-y-5">
          <p className="kicker">
            Featured · {CONTENT_TYPE_LABELS[article.content_type]}
            {article.is_sample ? " · Sample" : ""}
          </p>
          <h2 className="display text-4xl md:text-5xl">
            <Link href={href} className="hover:opacity-70">
              {article.title}
            </Link>
          </h2>
          {article.primary_scripture ? (
            <p className="max-w-xl text-lg italic leading-relaxed text-ink-muted">
              {article.primary_scripture}
            </p>
          ) : null}
          <p className="max-w-xl text-base leading-relaxed text-ink-muted">
            {truncate(article.excerpt || article.subtitle, 220)}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs uppercase tracking-kicker text-ink-subtle">
            {article.published_at ? <span>{formatDate(article.published_at)}</span> : null}
            <span>{article.reading_time_minutes} min read</span>
          </div>
          <Link href={href} className="btn btn-ghost w-fit">
            Read
          </Link>
        </div>
        <div
          className="min-h-[18rem] border border-rule bg-cover bg-center grayscale"
          style={{ backgroundImage: "url(/images/bible.jpg)" }}
          role="img"
          aria-label="Open Bible in natural light"
        />
      </article>
    );
  }

  return (
    <article className="border-t border-rule py-8">
      <p className="kicker mb-3">
        {CONTENT_TYPE_LABELS[article.content_type]}
        {article.is_sample ? " · Sample" : ""}
        {article.category_name ? ` · ${article.category_name}` : ""}
      </p>
      <h3 className="text-2xl font-bold tracking-tight md:text-3xl">
        <Link href={href} className="hover:opacity-70">
          {article.title}
        </Link>
      </h3>
      {article.primary_scripture ? (
        <p className="mt-3 text-sm italic text-ink-muted line-clamp-2">
          {article.primary_scripture}
        </p>
      ) : null}
      <p className="mt-4 text-sm leading-relaxed text-ink-muted">
        {truncate(article.excerpt || article.subtitle, 160)}
      </p>
      <div className="mt-5 flex flex-wrap gap-4 text-[0.65rem] uppercase tracking-kicker text-ink-subtle">
        {article.published_at ? <span>{formatDate(article.published_at)}</span> : null}
        <span>{article.reading_time_minutes} min</span>
        <Link href={href} className="text-ink hover:opacity-70">
          Read →
        </Link>
      </div>
    </article>
  );
}
