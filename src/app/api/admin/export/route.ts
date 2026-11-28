import { NextResponse } from "next/server";
import { z } from "zod";
import { withAdmin } from "@/lib/api";
import {
  getArticleById,
  getCollection,
  getCollectionChapters,
  getCollectionItems,
} from "@/lib/content";
import {
  exportArticlesDocx,
  exportArticlesMarkdown,
  exportCollectionDocx,
  exportCollectionMarkdown,
} from "@/lib/export";
import type { Article } from "@/lib/types";

const schema = z.object({
  format: z.enum(["markdown", "docx"]),
  article_ids: z.array(z.string()).optional(),
  collection_id: z.string().optional(),
});

export async function POST(request: Request) {
  return withAdmin(async () => {
    const body = schema.parse(await request.json());

    if (body.collection_id) {
      const collection = await getCollection(body.collection_id);
      if (!collection) {
        return NextResponse.json({ error: "Collection not found" }, { status: 404 });
      }
      const [chapters, items] = await Promise.all([
        getCollectionChapters(body.collection_id),
        getCollectionItems(body.collection_id),
      ]);
      const articlesById: Record<string, Article> = {};
      for (const item of items) {
        const article = await getArticleById(item.article_id);
        if (article) articlesById[article.id] = article;
      }
      if (body.format === "markdown") {
        const md = exportCollectionMarkdown(
          collection,
          chapters,
          items,
          articlesById,
        );
        return new NextResponse(md, {
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Content-Disposition": `attachment; filename="${collection.slug}.md"`,
          },
        });
      }
      const buffer = await exportCollectionDocx(
        collection,
        chapters,
        items,
        articlesById,
      );
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${collection.slug}.docx"`,
        },
      });
    }

    const ids = body.article_ids || [];
    if (!ids.length) {
      return NextResponse.json({ error: "No articles selected" }, { status: 400 });
    }
    const articles: Article[] = [];
    for (const id of ids) {
      const article = await getArticleById(id);
      if (article) articles.push(article);
    }

    if (body.format === "markdown") {
      const md = exportArticlesMarkdown(articles);
      return new NextResponse(md, {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="the-decrease-export.md"`,
        },
      });
    }

    const buffer = await exportArticlesDocx(articles);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="the-decrease-export.docx"`,
      },
    });
  });
}
