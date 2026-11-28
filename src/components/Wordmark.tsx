import Link from "next/link";
import { cn } from "@/lib/utils";

export function Wordmark({
  href = "/",
  className,
  size = "md",
  showScripture = false,
}: {
  href?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "hero";
  showScripture?: boolean;
}) {
  const sizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl md:text-3xl",
    hero: "text-5xl sm:text-6xl md:text-8xl",
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Link href={href} className={cn("wordmark block text-ink", sizes[size])}>
        The Decrease.
      </Link>
      {showScripture ? (
        <p className="kicker text-ink-subtle">
          He must increase. — John 3:30
        </p>
      ) : null}
    </div>
  );
}
