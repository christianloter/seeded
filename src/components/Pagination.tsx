import Link from "next/link";

export function Pagination({
  basePath,
  page,
  totalPages,
  searchParams,
}: {
  basePath: string;
  page: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  function href(p: number) {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([k, v]) => {
      if (v && k !== "page") params.set(k, v);
    });
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <nav
      className="mt-12 flex items-center justify-between border-t border-rule pt-6"
      aria-label="Pagination"
    >
      {page > 1 ? (
        <Link href={href(page - 1)} className="kicker text-ink hover:opacity-70">
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-xs uppercase tracking-kicker text-ink-subtle">
        Page {page} of {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={href(page + 1)} className="kicker text-ink hover:opacity-70">
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
