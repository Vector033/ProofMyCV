import { createHash, timingSafeEqual } from "node:crypto";

export type CronAuthResult = { ok: true } | { ok: false; status: 401 | 503 };

/**
 * Verifies `Authorization: Bearer <secret>` with constant-time comparison.
 * Fails closed with 503 when CRON_SECRET is unset (or empty), and 401 on mismatch.
 */
export function verifyCronAuth(authHeader: string | null, cronSecret: string | undefined): CronAuthResult {
  if (!cronSecret) return { ok: false, status: 503 };
  if (!authHeader?.startsWith("Bearer ")) return { ok: false, status: 401 };
  const token = authHeader.slice(7);
  if (!token) return { ok: false, status: 401 };
  const received = createHash("sha256").update(token).digest();
  const expected = createHash("sha256").update(cronSecret).digest();
  return timingSafeEqual(received, expected) ? { ok: true } : { ok: false, status: 401 };
}
