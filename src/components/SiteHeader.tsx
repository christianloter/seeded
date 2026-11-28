"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Wordmark } from "./Wordmark";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/devotionals", label: "Devotionals" },
  { href: "/scripture", label: "Scripture" },
  { href: "/journal", label: "Journal" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-site items-center justify-between gap-6 px-[var(--site-pad)] py-5">
        <Wordmark size="sm" showScripture={false} />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-[0.7rem] font-semibold uppercase tracking-kicker transition-opacity",
                  active ? "text-ink" : "text-ink-subtle hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/search"
            className="text-[0.7rem] font-semibold uppercase tracking-kicker text-ink-subtle hover:text-ink"
            aria-label="Search"
          >
            Search
          </Link>
        </nav>
        <button
          type="button"
          className="kicker lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open ? (
        <nav
          id="mobile-nav"
          className="border-t border-rule px-[var(--site-pad)] py-4 lg:hidden"
          aria-label="Mobile"
        >
          <ul className="space-y-3">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="kicker text-ink"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/search"
                className="kicker text-ink"
                onClick={() => setOpen(false)}
              >
                Search
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
