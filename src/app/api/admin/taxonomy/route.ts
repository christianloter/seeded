import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { withAdmin } from "@/lib/api";
import { listCategories, listSeries, listTags } from "@/lib/content";
import { sql } from "@/lib/db";
import { slugify } from "@/lib/utils";

export async function GET() {
  return withAdmin(async () => {
    const [categories, tags, series] = await Promise.all([
      listCategories(),
      listTags(),
      listSeries(),
    ]);
    return NextResponse.json({ categories, tags, series });
  });
}

const createSchema = z.object({
  kind: z.enum(["category", "tag", "series"]),
  name: z.string().min(1).max(200),
  description: z.string().optional().default(""),
  content_type: z.string().optional().default("all"),
});

export async function POST(request: Request) {
  return withAdmin(async () => {
    const body = createSchema.parse(await request.json());
    const id = nanoid();
    const slug = slugify(body.name);
    if (body.kind === "category") {
      await sql(
        `insert into categories (id, name, slug, description, content_type)
         values ($1,$2,$3,$4,$5)`,
        [id, body.name, slug, body.description, body.content_type],
      );
    } else if (body.kind === "tag") {
      await sql(`insert into tags (id, name, slug) values ($1,$2,$3)`, [
        id,
        body.name,
        slug,
      ]);
    } else {
      await sql(
        `insert into series (id, title, slug, description, content_type)
         values ($1,$2,$3,$4,$5)`,
        [id, body.name, slug, body.description, body.content_type],
      );
    }
    return NextResponse.json({ ok: true, id, slug });
  });
}

export async function DELETE(request: Request) {
  return withAdmin(async () => {
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get("kind");
    const id = searchParams.get("id");
    if (!kind || !id) {
      return NextResponse.json({ error: "kind and id required" }, { status: 400 });
    }
    if (kind === "category") await sql(`delete from categories where id = $1`, [id]);
    else if (kind === "tag") await sql(`delete from tags where id = $1`, [id]);
    else if (kind === "series") await sql(`delete from series where id = $1`, [id]);
    else return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
    return NextResponse.json({ ok: true });
  });
}
