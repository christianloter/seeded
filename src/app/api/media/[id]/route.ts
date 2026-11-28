import { getMedia } from "@/lib/content";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const media = await getMedia(id);
  if (!media?.data_base64) {
    return new Response("Not found", { status: 404 });
  }
  const buffer = Buffer.from(media.data_base64, "base64");
  return new Response(buffer, {
    headers: {
      "Content-Type": media.mime_type,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${media.original_name.replace(/"/g, "")}"`,
    },
  });
}
