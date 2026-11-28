import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-site flex-col justify-center px-[var(--site-pad)]">
      <p className="kicker">404</p>
      <h1 className="display mt-4 text-5xl">Page not found</h1>
      <p className="mt-4 max-w-md text-ink-muted">
        The page you requested is not available. Return to the archive and continue reading.
      </p>
      <Link href="/" className="btn mt-8 w-fit">
        Home
      </Link>
    </div>
  );
}
