import { NextResponse } from "next/server";
import { getSessionAdmin } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";

export async function GET() {
  await ensureBootstrap();
  const admin = await getSessionAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
}
