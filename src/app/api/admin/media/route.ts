import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { withAdmin } from "@/lib/api";
import { listMedia } from "@/lib/content";
import { sql } from "@/lib/db";
import { slugify } from "@/lib/utils";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "text/markdown",
]);

export async function GET() {
  return withAdmin(async () => {
    const items = await listMedia();
    return NextResponse.json({ items });
  });
}

export async function POST(request: Request) {
  return withAdmin(async () => {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File required" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File too large (max 8MB)" },
        { status: 400 },
      );
    }
    if (!ALLOWED.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type" },
        { status: 400 },
      );
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const id = nanoid();
    const original = file.name || "upload";
    const filename = `${id}-${slugify(original) || "file"}`;
    await sql(
      `insert into media (id, filename, original_name, mime_type, size_bytes, alt_text, caption, data_base64)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        filename,
        original,
        file.type,
        file.size,
        String(form.get("alt_text") || ""),
        String(form.get("caption") || ""),
        buffer.toString("base64"),
      ],
    );
    return NextResponse.json({
      media: {
        id,
        filename,
        original_name: original,
        mime_type: file.type,
        size_bytes: file.size,
        url: `/api/media/${id}`,
      },
    });
  });
}
