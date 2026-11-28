import { NextResponse } from "next/server";
import { withAdmin } from "@/lib/api";
import { sql } from "@/lib/db";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAdmin(async () => {
    const { id } = await context.params;
    await sql(`delete from media where id = $1`, [id]);
    return NextResponse.json({ ok: true });
  });
}
