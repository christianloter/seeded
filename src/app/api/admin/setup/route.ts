import { NextResponse } from "next/server";
import { z } from "zod";
import { adminCount, createAdmin, createSession } from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(120),
  password: z.string().min(10).max(200),
});

export async function GET() {
  await ensureBootstrap();
  const count = await adminCount();
  return NextResponse.json({ needsSetup: count === 0 });
}

export async function POST(request: Request) {
  await ensureBootstrap();
  const count = await adminCount();
  if (count > 0) {
    return NextResponse.json(
      { error: "Setup already completed." },
      { status: 403 },
    );
  }
  const body = schema.parse(await request.json());
  const admin = await createAdmin(body);
  await createSession(admin.id);
  return NextResponse.json({
    ok: true,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
}
