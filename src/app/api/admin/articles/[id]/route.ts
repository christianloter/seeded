import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/api";
import {
  articleInputSchema,
  deleteArticle,
  duplicateArticle,
  getArticleTagIds,
  updateArticle,
} from "@/lib/articles-admin";
import { getArticleById } from "@/lib/content";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const article = await getArticleById(id);
    if (!article) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const tag_ids = await getArticleTagIds(id);
    return NextResponse.json({ article, tag_ids });
  });
}

export async function PUT(request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const existing = await getArticleById(id);
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const body = articleInputSchema.parse(await request.json());
    const article = await updateArticle(id, body);
    return NextResponse.json({ article });
  });
}

export async function DELETE(_request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    await deleteArticle(id);
    return NextResponse.json({ ok: true });
  });
}

export async function POST(request: Request, context: Ctx) {
  return withAdmin(async () => {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    if (searchParams.get("action") === "duplicate") {
      const article = await duplicateArticle(id);
      return NextResponse.json({ article });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  });
}
