import Link from "next/link";
import { listAdminArticles, listCollections, listMedia } from "@/lib/content";
import { sqlOne } from "@/lib/db";

export default async function AdminDashboardPage() {
  const [articles, media, collections, published] = await Promise.all([
    listAdminArticles({ limit: 8 }),
    listMedia(),
    listCollections(),
    sqlOne<{ count: string }>(
      `select count(*)::text as count from articles where status = 'published'`,
    ),
  ]);

  return (
    <div className="space-y-10">
      <header>
        <p className="kicker">Dashboard</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Write & publish</h1>
        <p className="mt-3 max-w-2xl text-ink-muted">
          Manage devotionals, Scripture studies, journal entries, and resources.
          Export collections when you are ready to shape a manuscript.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Published", value: published?.count ?? "0" },
          { label: "All articles", value: String(articles.total) },
          { label: "Media files", value: String(media.length) },
        ].map((stat) => (
          <div key={stat.label} className="border border-rule bg-paper-elevated p-5">
            <p className="kicker">{stat.label}</p>
            <p className="mt-3 text-3xl font-bold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/admin/articles/new" className="btn">
          New article
        </Link>
        <Link href="/admin/media" className="btn btn-ghost">
          Media library
        </Link>
        <Link href="/admin/collections" className="btn btn-ghost">
          Book collections ({collections.length})
        </Link>
        <Link href="/admin/export" className="btn btn-ghost">
          Export / backup
        </Link>
      </div>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Recent articles</h2>
          <Link href="/admin/articles" className="kicker text-ink-subtle hover:text-ink">
            View all →
          </Link>
        </div>
        <ul className="divide-y divide-rule border-y border-rule bg-paper-elevated">
          {articles.items.map((article) => (
            <li key={article.id} className="flex items-center justify-between gap-4 px-4 py-4">
              <div>
                <p className="kicker mb-1">
                  {article.content_type} · {article.status}
                  {article.is_sample ? " · sample" : ""}
                </p>
                <Link
                  href={`/admin/articles/${article.id}`}
                  className="font-semibold hover:opacity-70"
                >
                  {article.title}
                </Link>
              </div>
              <Link
                href={`/admin/articles/${article.id}`}
                className="kicker text-ink-subtle"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
