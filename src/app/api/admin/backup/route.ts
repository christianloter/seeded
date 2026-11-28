import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/api";
import { sql } from "@/lib/db";
import { exportSiteBackup } from "@/lib/export";

export async function GET() {
  return withAdmin(async () => {
    const [
      articles,
      categories,
      tags,
      series,
      article_tags,
      mediaMeta,
      collections,
      collection_chapters,
      collection_items,
      site_settings,
    ] = await Promise.all([
      sql(`select * from articles order by created_at`),
      sql(`select * from categories order by name`),
      sql(`select * from tags order by name`),
      sql(`select * from series order by title`),
      sql(`select * from article_tags`),
      sql(
        `select id, filename, original_name, mime_type, size_bytes, alt_text, caption, created_at, data_base64 from media`,
      ),
      sql(`select * from collections`),
      sql(`select * from collection_chapters`),
      sql(`select * from collection_items`),
      sql(`select * from site_settings`),
    ]);

    const payload = {
      exported_at: new Date().toISOString(),
      format: "the-decrease-backup-v1",
      articles,
      categories,
      tags,
      series,
      article_tags,
      media: mediaMeta,
      collections,
      collection_chapters,
      collection_items,
      site_settings,
    };

    const body = exportSiteBackup(payload);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="the-decrease-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  });
}
