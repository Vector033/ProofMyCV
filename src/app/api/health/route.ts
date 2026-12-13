import { NextResponse } from "next/server";
import { sql } from "@/db";

export const dynamic = "force-dynamic";

const OK_CACHE = { "cache-control": "public, s-maxage=60, stale-while-revalidate=300" };
const NO_STORE = { "cache-control": "no-store" };
const HEALTH_TIMEOUT_MS = 4000;

export async function GET() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      sql`select 1`,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), HEALTH_TIMEOUT_MS);
      }),
    ]);
    return NextResponse.json({ ok: true }, { status: 200, headers: OK_CACHE });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503, headers: NO_STORE });
  } finally {
    if (timer) clearTimeout(timer);
  }
}
