import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import { Wordmark } from "@/components/Wordmark";
import { listPublishedArticles } from "@/lib/content";

export default async function HomePage() {
  const featured = await listPublishedArticles({
    contentType: "devotional",
    featured: true,
    limit: 1,
  });
  const latest = await listPublishedArticles({ limit: 6 });
  const featuredItem = featured.items[0] ?? latest.items[0];

  return (
    <div>
      <section className="relative min-h-[88vh] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center grayscale"
          style={{ backgroundImage: "url(/images/hero.jpg)" }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/45 to-black/70" />
        <div className="relative mx-auto flex min-h-[88vh] max-w-site flex-col justify-end px-[var(--site-pad)] pb-16 pt-28 text-white md:pb-20">
          <Wordmark
            size="hero"
            className="fade-up text-white [&_a]:text-white"
            showScripture={false}
          />
          <p className="fade-up delay-1 mt-6 max-w-2xl text-2xl font-light tracking-wide md:text-3xl">
            Less of me. More of Him.
          </p>
          <p className="fade-up delay-2 mt-5 kicker text-white/70">
            Devotionals · Scripture · Reflection · Discipleship
          </p>
          <div className="fade-up delay-3 mt-10">
            <Link
              href="/devotionals"
              className="btn border-white bg-white text-ink hover:bg-transparent hover:text-white"
            >
              Explore Devotionals
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-site px-[var(--site-pad)]">
        {featuredItem ? <ArticleCard article={featuredItem} featured /> : null}

        <section className="border-t border-rule py-14">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="kicker">Latest Writing</p>
              <h2 className="mt-3 display text-3xl md:text-4xl">From the archive</h2>
            </div>
            <Link href="/search" className="kicker text-ink-subtle hover:text-ink">
              Search →
            </Link>
          </div>
          <div className="grid gap-2 md:grid-cols-2 md:gap-x-12">
            {latest.items
              .filter((item) => item.id !== featuredItem?.id)
              .map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
          </div>
        </section>

        <section className="grid gap-0 border-t border-rule py-16 md:grid-cols-4">
          {[
            {
              href: "/devotionals",
              label: "Devotionals",
              copy: "Daily and weekly reflections rooted in Scripture.",
            },
            {
              href: "/scripture",
              label: "Scripture",
              copy: "Studies, word work, and biblical teaching.",
            },
            {
              href: "/journal",
              label: "Journal",
              copy: "Quieter notes on growth, prayer, and discipleship.",
            },
            {
              href: "/resources",
              label: "Resources",
              copy: "Guides, plans, and materials for the long walk.",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group border-t border-rule py-8 md:border-t-0 md:border-l md:px-6 md:first:border-l-0 md:first:pl-0"
            >
              <p className="kicker mb-3">{item.label}</p>
              <p className="text-sm leading-relaxed text-ink-muted group-hover:text-ink">
                {item.copy}
              </p>
              <p className="mt-6 text-[0.7rem] font-semibold uppercase tracking-kicker">
                Enter →
              </p>
            </Link>
          ))}
        </section>

        <section className="border-t border-rule py-24 text-center">
          <p className="display text-4xl md:text-6xl">He must increase.</p>
          <p className="kicker mt-6">John 3:30</p>
        </section>
      </div>
    </div>
  );
}
