import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "The Decrease exists to glorify God, share His Word, and encourage a life of humility rooted in John 3:30.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-site px-[var(--site-pad)] py-14 md:py-20">
      <div className="grid gap-14 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="kicker">About</p>
          <h1 className="display mt-4 text-5xl md:text-6xl">The Decrease.</h1>
          <p className="mt-8 max-w-xl text-2xl leading-relaxed text-ink-muted">
            Less of me. More of Him.
          </p>
          <figure className="scripture-callout mt-12 max-w-xl">
            <blockquote className="text-2xl leading-relaxed md:text-3xl">
              “He must increase, but I must decrease.”
            </blockquote>
            <figcaption className="mt-4 text-xs uppercase tracking-kicker text-ink-subtle">
              John 3:30 · NKJV
            </figcaption>
          </figure>
        </div>
        <div
          className="min-h-[22rem] border border-rule bg-cover bg-center grayscale"
          style={{ backgroundImage: "url(/images/path.jpg)" }}
          role="img"
          aria-label="A path through open landscape"
        />
      </div>

      <div className="mx-auto mt-20 max-w-prose space-y-6 text-lg leading-relaxed text-ink-muted">
        <p>
          The Decrease is a personal Christian ministry—a growing home for
          devotionals, biblical reflections, Scripture studies, teaching
          materials, and resources.
        </p>
        <p>
          The name comes from John 3:30. It names a way of life: humility,
          surrender, and the glad conviction that Jesus Christ must increase
          while we decrease. This work is not about building a personal brand
          or drawing attention to an author. It exists to glorify God, share
          His Word, encourage spiritual growth, and equip people to walk with
          Christ.
        </p>
        <p>
          <span className="font-semibold text-ink">Mission.</span> To glorify
          God, share His Word, and equip people to grow in Christ and walk
          faithfully with Him.
        </p>
        <p>
          Writing published here aims to be Christ-centered, Scripture-focused,
          thoughtful, and theologically grounded—modern without being trendy,
          reverent without being distant.
        </p>
        <p>
          The author’s name appears where it is useful—in bylines and brief
          notes—but never as the center of the story. The center belongs to
          Christ.
        </p>
        <p>
          Over time, this library is intended to grow into material that can
          serve ongoing ministry and, eventually, published collections. Until
          then, it remains a quiet place for Word and walk.
        </p>
      </div>

      <div className="mt-16 flex flex-wrap gap-4 border-t border-rule pt-10">
        <Link href="/devotionals" className="btn">
          Read Devotionals
        </Link>
        <Link href="/scripture" className="btn btn-ghost">
          Explore Scripture
        </Link>
      </div>
    </div>
  );
}
