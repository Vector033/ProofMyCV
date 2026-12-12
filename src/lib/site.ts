import "server-only";
import { headers } from "next/headers";
import { resolveOrigin } from "./auth-utils";

/** Google sign-in is shown only where the provider is configured (see README "Google sign-in"). */
export function googleEnabled() {
  return process.env.GOOGLE_AUTH_ENABLED === "true";
}

/** Canonical site origin for OAuth redirect URLs (locked to env config in production). */
export async function requestOrigin() {
  const h = await headers();
  return resolveOrigin({
    appUrl: process.env.APP_URL,
    vercelProdUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    nodeEnv: process.env.NODE_ENV,
    headerOrigin: h.get("origin"),
    forwardedHost: h.get("x-forwarded-host"),
    forwardedProto: h.get("x-forwarded-proto"),
    host: h.get("host"),
  });
}
