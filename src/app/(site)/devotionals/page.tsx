import type { Metadata } from "next";
import { ArchivePage } from "@/components/ArchivePage";

export const metadata: Metadata = {
  title: "Devotionals",
  description:
    "A searchable archive of devotionals rooted in Scripture—written to encourage growth in Christ.",
};

export default function DevotionalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ArchivePage
      contentType="devotional"
      title="Devotionals"
      description="Reflections meant for unhurried reading—centered on Scripture, humility, and walking with Christ."
      basePath="/devotionals"
      showBibleFilters
      searchParams={searchParams}
    />
  );
}
