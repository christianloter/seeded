import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/api";
import { articleInputSchema, createArticle } from "@/lib/articles-admin";
import { listAdminArticles } from "@/lib/content";
import type { ContentType } from "@/lib/types";

export async function GET(request: Request) {
  return withAdmin(async () => {
    const { searchParams } = new URL(request.url);
    const contentType = searchParams.get("type") as ContentType | null;
    const status = searchParams.get("status") || undefined;
    const q = searchParams.get("q") || undefined;
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = 50;
    const result = await listAdminArticles({
      contentType: contentType || undefined,
      status,
      q,
      limit,
      offset: (page - 1) * limit,
    });
    return NextResponse.json(result);
  });
}

export async function POST(request: Request) {
  return withAdmin(async () => {
    const body = articleInputSchema.parse(await request.json());
    const article = await createArticle(body);
    return NextResponse.json({ article });
  });
}
