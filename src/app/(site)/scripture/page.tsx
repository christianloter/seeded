import type { Metadata } from "next";
import { ArchivePage } from "@/components/ArchivePage";

export const metadata: Metadata = {
  title: "Scripture",
  description:
    "Bible studies, word studies, and theological reflections. Translations are identified for each passage.",
};

export default function ScripturePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ArchivePage
      contentType="scripture"
      title="Scripture"
      description="Biblical teaching and careful study—organized by testament, book, topic, and series. Passages cite their translation and are not presented as an authoritative Bible service."
      basePath="/scripture"
      showBibleFilters
      searchParams={searchParams}
    />
  );
}
