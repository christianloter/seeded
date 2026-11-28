import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { withAdmin } from "@/lib/api";
import {
  getCollection,
  getCollectionChapters,
  getCollectionItems,
} from "@/lib/content";
import { sql } from "@/lib/db";
import { slugify } from "@/lib/utils";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const collection = await getCollection(id);
    if (!collection) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const [chapters, items] = await Promise.all([
      getCollectionChapters(id),
      getCollectionItems(id),
    ]);
    return NextResponse.json({ collection, chapters, items });
  });
}

const updateSchema = z.object({
  title: z.string().min(1),
  introduction: z.string().optional().default(""),
  status: z.enum(["draft", "published", "archived"]),
  chapters: z
    .array(
      z.object({
        id: z.string().optional(),
        title: z.string().min(1),
        introduction: z.string().optional().default(""),
        sort_order: z.number().int(),
      }),
    )
    .optional()
    .default([]),
  items: z
    .array(
      z.object({
        id: z.string().optional(),
        article_id: z.string(),
        chapter_id: z.string().nullable().optional(),
        sort_order: z.number().int(),
      }),
    )
    .optional()
    .default([]),
});

export async function PUT(request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const body = updateSchema.parse(await request.json());
    await sql(
      `update collections set title=$2, slug=$3, introduction=$4, status=$5, updated_at=now()
       where id=$1`,
      [id, body.title, slugify(body.title), body.introduction, body.status],
    );

    await sql(`delete from collection_items where collection_id = $1`, [id]);
    await sql(`delete from collection_chapters where collection_id = $1`, [id]);

    const chapterIdMap = new Map<string, string>();
    for (const chapter of body.chapters) {
      const chapterId = chapter.id && !chapter.id.startsWith("tmp-")
        ? chapter.id
        : nanoid();
      chapterIdMap.set(chapter.id || chapterId, chapterId);
      await sql(
        `insert into collection_chapters (id, collection_id, title, introduction, sort_order)
         values ($1,$2,$3,$4,$5)`,
        [
          chapterId,
          id,
          chapter.title,
          chapter.introduction,
          chapter.sort_order,
        ],
      );
    }

    for (const item of body.items) {
      let chapterId = item.chapter_id ?? null;
      if (chapterId && chapterIdMap.has(chapterId)) {
        chapterId = chapterIdMap.get(chapterId)!;
      }
      await sql(
        `insert into collection_items (id, collection_id, chapter_id, article_id, sort_order)
         values ($1,$2,$3,$4,$5)`,
        [nanoid(), id, chapterId, item.article_id, item.sort_order],
      );
    }

    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    await sql(`delete from collections where id = $1`, [id]);
    return NextResponse.json({ ok: true });
  });
}
