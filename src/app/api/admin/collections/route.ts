import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { withAdmin } from "@/lib/api";
import { listCollections } from "@/lib/content";
import { sql } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function GET() {
  return withAdmin(async () => {
    const items = await listCollections();
    return NextResponse.json({ items });
  });
}

const schema = z.object({
  title: z.string().min(1),
  introduction: z.string().optional().default(""),
  status: z.enum(["draft", "published", "archived"]).optional().default("draft"),
});

export async function POST(request: Request) {
  return withAdmin(async () => {
    const body = schema.parse(await request.json());
    const id = nanoid();
    const slug = slugify(body.title);
    await sql(
      `insert into collections (id, title, slug, introduction, status)
       values ($1,$2,$3,$4,$5)`,
      [id, body.title, slug, body.introduction, body.status],
    );
    return NextResponse.json({ id, slug });
  });
}
