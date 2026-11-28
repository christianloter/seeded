import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  verifyPassword,
} from "@/lib/auth";
import { ensureBootstrap } from "@/lib/bootstrap";
import { sqlOne } from "@/lib/db";
import type { Admin } from "@/lib/types";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  await ensureBootstrap();
  const body = schema.parse(await request.json());
  const admin = await sqlOne<Admin>(
    `select * from admins where email = $1`,
    [body.email.toLowerCase().trim()],
  );
  if (!admin || !(await verifyPassword(body.password, admin.password_hash))) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }
  await createSession(admin.id);
  return NextResponse.json({
    ok: true,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
}
