"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/taxonomy", label: "Taxonomy" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/export", label: "Export" },
];

export function AdminNav({ name }: { name: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <aside className="border-b border-rule bg-[#ebeae4] lg:min-h-screen lg:w-60 lg:border-b-0 lg:border-r">
      <div className="px-5 py-6">
        <p className="wordmark text-sm">The Decrease.</p>
        <p className="mt-1 text-[0.65rem] uppercase tracking-kicker text-ink-subtle">
          Admin
        </p>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:block lg:space-y-1 lg:overflow-visible lg:px-3">
        {LINKS.map((link) => {
          const active =
            link.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "block whitespace-nowrap px-3 py-2 text-[0.7rem] font-semibold uppercase tracking-kicker",
                active ? "bg-ink text-white" : "text-ink-muted hover:text-ink",
              )}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden border-t border-rule px-5 py-5 lg:block">
        <p className="text-sm text-ink">{name}</p>
        <div className="mt-3 flex flex-col gap-2">
          <Link href="/" className="text-xs text-ink-muted hover:text-ink">
            View site →
          </Link>
          <button
            type="button"
            onClick={logout}
            className="text-left text-xs text-ink-muted hover:text-ink"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
