import Link from "next/link";
import { Wordmark } from "./Wordmark";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule">
      <div className="mx-auto grid max-w-site gap-10 px-[var(--site-pad)] py-14 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Wordmark size="md" showScripture />
          <p className="max-w-md text-sm leading-relaxed text-ink-muted">
            To glorify God, share His Word, and equip people to grow in Christ
            and walk faithfully with Him.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 text-sm">
          <div className="space-y-3">
            <p className="kicker">Explore</p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/devotionals" className="hover:text-ink">
                  Devotionals
                </Link>
              </li>
              <li>
                <Link href="/scripture" className="hover:text-ink">
                  Scripture
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-ink">
                  Journal
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-ink">
                  Resources
                </Link>
              </li>
            </ul>
          </div>
          <div className="space-y-3">
            <p className="kicker">Ministry</p>
            <ul className="space-y-2 text-ink-muted">
              <li>
                <Link href="/about" className="hover:text-ink">
                  About
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-ink">
                  Search
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-rule">
        <div className="mx-auto flex max-w-site flex-col gap-2 px-[var(--site-pad)] py-6 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>Less of me. More of Him.</p>
          <p>Scripture quotations identified by translation. NKJV used unless noted.</p>
        </div>
      </div>
    </footer>
  );
}
