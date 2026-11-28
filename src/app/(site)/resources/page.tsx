import type { Metadata } from "next";
import { ArchivePage } from "@/components/ArchivePage";

export const metadata: Metadata = {
  title: "Resources",
  description:
    "Bible study guides, prayer helps, reading plans, and discipleship materials.",
};

export default function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <ArchivePage
      contentType="resource"
      title="Resources"
      description="A growing library of practical helps—guides, plans, collections, and teaching materials for the long walk of faith."
      basePath="/resources"
      searchParams={searchParams}
    />
  );
}
