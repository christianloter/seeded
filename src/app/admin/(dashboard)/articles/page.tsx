import Link from "next/link";
import { listAdminArticles } from "@/lib/content";
import { formatDate } from "@/lib/utils";

export default async function AdminArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const { items, total } = await listAdminArticles({
    contentType: sp.type as
      | "devotional"
      | "scripture"
      | "journal"
      | "resource"
      | undefined,
    status: sp.status,
    q: sp.q,
    limit: 100,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="kicker">Articles</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            All writing ({total})
          </h1>
        </div>
        <Link href="/admin/articles/new" className="btn">
          New article
        </Link>
      </div>

      <form className="grid gap-3 border border-rule bg-paper-elevated p-4 md:grid-cols-4">
        <input
          name="q"
          className="input md:col-span-2"
          placeholder="Search title or slug"
          defaultValue={sp.q || ""}
        />
        <select name="type" className="select" defaultValue={sp.type || ""}>
          <option value="">All types</option>
          <option value="devotional">Devotional</option>
          <option value="scripture">Scripture</option>
          <option value="journal">Journal</option>
          <option value="resource">Resource</option>
        </select>
        <select name="status" className="select" defaultValue={sp.status || ""}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="scheduled">Scheduled</option>
          <option value="archived">Archived</option>
        </select>
        <button type="submit" className="btn md:col-span-4 md:w-fit">
          Filter
        </button>
      </form>

      <div className="overflow-x-auto border border-rule bg-paper-elevated">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-rule text-[0.65rem] uppercase tracking-kicker text-ink-subtle">
            <tr>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Updated</th>
            </tr>
          </thead>
          <tbody>
            {items.map((article) => (
              <tr key={article.id} className="border-b border-rule last:border-0">
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/articles/${article.id}`}
                    className="font-semibold hover:opacity-70"
                  >
                    {article.title}
                  </Link>
                  {article.is_sample ? (
                    <span className="ml-2 text-xs text-ink-subtle">sample</span>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-ink-muted">{article.content_type}</td>
                <td className="px-4 py-3 text-ink-muted">{article.status}</td>
                <td className="px-4 py-3 text-ink-muted">
                  {formatDate(article.updated_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
