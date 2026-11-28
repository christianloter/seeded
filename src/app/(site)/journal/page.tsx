import type { Metadata } from "next";
import { ArchivePage } from "@/components/ArchivePage";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Personal reflections on Scripture, prayer, discipleship, and spiritual growth.",
};

export default function JournalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ArchivePage
      contentType="journal"
      title="Journal"
      description="Quieter writing—lessons learned, observations from Scripture, and notes on prayer and discipleship."
      basePath="/journal"
      searchParams={searchParams}
    />
  );
}
