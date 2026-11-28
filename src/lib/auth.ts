import { cookies } from "next/headers";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { nanoid } from "nanoid";
import { sql, sqlOne } from "./db";
import type { Admin } from "./types";

const COOKIE_NAME = "td_session";
const SESSION_DAYS = 14;

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "local-dev-only-change-me-the-decrease";
  return new TextEncoder().encode(secret);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function adminCount(): Promise<number> {
  const row = await sqlOne<{ count: string }>(
    "select count(*)::text as count from admins",
  );
  return Number(row?.count ?? 0);
}

export async function createAdmin(input: {
  email: string;
  name: string;
  password: string;
}): Promise<Admin> {
  const id = nanoid();
  const password_hash = await hashPassword(input.password);
  const rows = await sql<Admin>(
    `insert into admins (id, email, name, password_hash)
     values ($1, $2, $3, $4)
     returning *`,
    [id, input.email.toLowerCase().trim(), input.name.trim(), password_hash],
  );
  return rows[0];
}

export async function createSession(adminId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expires = new Date();
  expires.setDate(expires.getDate() + SESSION_DAYS);

  await sql(
    `insert into sessions (id, admin_id, token_hash, expires_at)
     values ($1, $2, $3, $4)`,
    [nanoid(), adminId, tokenHash, expires.toISOString()],
  );

  const jwt = await new SignJWT({ sid: tokenHash, aid: adminId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getAuthSecret());

  const jar = await cookies();
  jar.set(COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });

  return jwt;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const value = jar.get(COOKIE_NAME)?.value;
  if (value) {
    try {
      const { payload } = await jwtVerify(value, getAuthSecret());
      const sid = typeof payload.sid === "string" ? payload.sid : null;
      if (sid) {
        await sql("delete from sessions where token_hash = $1", [sid]);
      }
    } catch {
      // ignore invalid token
    }
  }
  jar.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionAdmin(): Promise<Admin | null> {
  const jar = await cookies();
  const value = jar.get(COOKIE_NAME)?.value;
  if (!value) return null;

  try {
    const { payload } = await jwtVerify(value, getAuthSecret());
    const sid = typeof payload.sid === "string" ? payload.sid : null;
    const aid = typeof payload.aid === "string" ? payload.aid : null;
    if (!sid || !aid) return null;

    const session = await sqlOne<{
      admin_id: string;
      expires_at: string;
    }>(
      `select admin_id, expires_at from sessions
       where token_hash = $1 and admin_id = $2`,
      [sid, aid],
    );
    if (!session) return null;
    if (new Date(session.expires_at) < new Date()) {
      await sql("delete from sessions where token_hash = $1", [sid]);
      return null;
    }

    return sqlOne<Admin>("select * from admins where id = $1", [aid]);
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<Admin> {
  const admin = await getSessionAdmin();
  if (!admin) {
    throw new AuthError("Unauthorized");
  }
  return admin;
}

export class AuthError extends Error {
  status = 401;
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
