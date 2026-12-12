import { NextResponse } from "next/server";
import { lt } from "drizzle-orm";
import { db, sql } from "@/db";
import { rateLimits } from "@/db/schema";
import { verifyCronAuth } from "@/lib/cron-auth";
import { findDemoUserId, seedDemoForUser } from "@/lib/data";
import { createAdminClient, demoEmail } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };
const RATE_LIMIT_RETENTION_MS = 48 * 3600 * 1000;

export async function GET(request: Request) {
  const auth = verifyCronAuth(request.headers.get("authorization"), process.env.CRON_SECRET);
  if (!auth.ok) {
    return NextResponse.json({ ok: false }, { status: auth.status, headers: NO_STORE });
  }

  let dbOk = false;
  let authOk = false;
  try {
    await sql`select 1`;
    dbOk = true;

    const { error: authErr } = await createAdminClient().auth.admin.listUsers({ page: 1, perPage: 1 });
    if (authErr) throw authErr;
    authOk = true;

    const cutoff = new Date(Date.now() - RATE_LIMIT_RETENTION_MS);
    const purged = await db.delete(rateLimits).where(lt(rateLimits.windowStart, cutoff)).returning({ key: rateLimits.key });

    let demoReset = false;
    const email = demoEmail();
    if (email) {
      const demoUserId = await findDemoUserId(email);
      if (demoUserId) {
        await seedDemoForUser(demoUserId);
        demoReset = true;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        db: dbOk,
        auth: authOk,
        rateLimitsPurged: purged.length,
        demoReset,
        ts: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE },
    );
  } catch (e) {
    console.error("keepalive failed", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ ok: false, db: dbOk, auth: authOk }, { status: 500, headers: NO_STORE });
  }
}
