import Link from "next/link";
import type { Article } from "@/lib/types";
import { CONTENT_TYPE_LABELS, CONTENT_TYPE_PATHS } from "@/lib/types";
import { articlePath, formatDate, parseTagList } from "@/lib/utils";
import { ShareActions } from "./ShareActions";

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  if (!children) return null;
  return (
    <section className="mt-12 border-t border-rule pt-8">
      <p className="kicker mb-4">{label}</p>
      <div className="prose-article text-[1.05rem]">{children}</div>
    </section>
  );
}

export function ArticleView({
  article,
  related,
}: {
  article: Article;
  related: Article[];
}) {
  const tags = parseTagList(article.tag_names);
  const tagSlugs = parseTagList(article.tag_slugs);

  return (
    <article className="mx-auto max-w-site px-[var(--site-pad)] py-12 md:py-16">
      <div className="mx-auto max-w-prose">
        <p className="kicker fade-in">
          <Link
            href={`/${CONTENT_TYPE_PATHS[article.content_type]}`}
            className="hover:text-ink"
          >
            {CONTENT_TYPE_LABELS[article.content_type]}
          </Link>
          {article.category_name ? ` · ${article.category_name}` : ""}
          {article.is_sample ? " · Sample Content" : ""}
        </p>
        <h1 className="display fade-up mt-5 text-4xl md:text-6xl">
          {article.title}
        </h1>
        {article.subtitle ? (
          <p className="fade-up delay-1 mt-5 text-xl leading-relaxed text-ink-muted">
            {article.subtitle}
          </p>
        ) : null}
        <div className="fade-up delay-2 mt-6 flex flex-wrap gap-4 text-[0.7rem] uppercase tracking-kicker text-ink-subtle">
          {article.author_name ? <span>{article.author_name}</span> : null}
          {article.published_at ? (
            <time dateTime={article.published_at}>
              {formatDate(article.published_at)}
            </time>
          ) : null}
          <span>{article.reading_time_minutes} min read</span>
          {article.series_title ? (
            <Link
              href={`/${CONTENT_TYPE_PATHS[article.content_type]}?series=${article.series_slug}`}
              className="hover:text-ink"
            >
              Series: {article.series_title}
            </Link>
          ) : null}
        </div>

        {article.is_sample ? (
          <p className="mt-8 border border-rule bg-paper-elevated px-4 py-3 text-sm text-ink-muted">
            This entry is labeled sample content for demonstration of layout and
            publishing features. It is not presented as genuine published
            ministry writing.
          </p>
        ) : null}

        {article.primary_scripture ? (
          <figure className="scripture-callout fade-up delay-3 mt-10">
            <blockquote className="text-xl leading-relaxed md:text-2xl">
              {article.primary_scripture}
            </blockquote>
            <figcaption className="mt-3 text-xs uppercase tracking-kicker text-ink-subtle">
              Translation: {article.scripture_translation || "NKJV"}
            </figcaption>
          </figure>
        ) : null}

        <div
          className="prose-article mt-10"
          dangerouslySetInnerHTML={{ __html: article.body_html }}
        />

        {article.supporting_scripture ? (
          <Section label="Supporting Scripture">
            <p className="whitespace-pre-wrap">{article.supporting_scripture}</p>
          </Section>
        ) : null}

        {article.biblical_context ? (
          <Section label="Biblical Context">
            <p className="whitespace-pre-wrap">{article.biblical_context}</p>
          </Section>
        ) : null}

        {article.personal_reflection ? (
          <Section label="Reflection">
            <p className="whitespace-pre-wrap">{article.personal_reflection}</p>
          </Section>
        ) : null}

        {article.practical_application ? (
          <Section label="Application">
            <p className="whitespace-pre-wrap">{article.practical_application}</p>
          </Section>
        ) : null}

        {article.reflection_questions ? (
          <Section label="Reflection Questions">
            <ul className="list-disc space-y-2 pl-5">
              {article.reflection_questions
                .split("\n")
                .map((q) => q.trim())
                .filter(Boolean)
                .map((q) => (
                  <li key={q}>{q}</li>
                ))}
            </ul>
          </Section>
        ) : null}

        {article.closing_prayer ? (
          <Section label="Closing Prayer">
            <p className="italic whitespace-pre-wrap">{article.closing_prayer}</p>
          </Section>
        ) : null}

        {tags.length ? (
          <div className="mt-12 flex flex-wrap gap-3">
            {tags.map((tag, i) => (
              <Link
                key={tag}
                href={`/${CONTENT_TYPE_PATHS[article.content_type]}?tag=${tagSlugs[i] || tag}`}
                className="border border-rule px-3 py-1 text-[0.65rem] uppercase tracking-kicker text-ink-muted hover:border-ink hover:text-ink"
              >
                {tag}
              </Link>
            ))}
          </div>
        ) : null}

        <div className="mt-10">
          <ShareActions
            title={article.title}
            scripture={article.primary_scripture}
          />
        </div>
      </div>

      {related.length ? (
        <section className="mt-20 border-t border-rule pt-12">
          <p className="kicker mb-8">Related Writing</p>
          <div className="grid gap-8 md:grid-cols-3">
            {related.map((item) => (
              <div key={item.id} className="border-t border-rule pt-5">
                <p className="kicker mb-2">
                  {CONTENT_TYPE_LABELS[item.content_type]}
                </p>
                <h2 className="text-xl font-bold tracking-tight">
                  <Link
                    href={articlePath(item.content_type, item.slug)}
                    className="hover:opacity-70"
                  >
                    {item.title}
                  </Link>
                </h2>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
