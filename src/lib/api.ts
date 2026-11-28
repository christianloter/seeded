import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "./auth";
import { ensureBootstrap } from "./bootstrap";

export async function withAdmin<T>(
  handler: () => Promise<T>,
): Promise<NextResponse | T> {
  try {
    await ensureBootstrap();
    await requireAdmin();
    return await handler();
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation failed", details: error },
        { status: 400 },
      );
    }
    console.error(error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Server error" },
      { status: 500 },
    );
  }
}
