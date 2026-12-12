// Pure helpers for sign-in flows, kept apart from server-only modules so they can be unit tested.

/** Only same-site paths are allowed as a post-login destination. */
export function safeNext(next: string | null | undefined, fallback = "/app") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

/** "Chrome on Windows" from a user agent; good enough to recognise your own devices. */
export function describeAgent(ua: string | null): { device: string; kind: "desktop" | "mobile" } {
  if (!ua) return { device: "Unknown device", kind: "desktop" };
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /node|undici|curl|python/i.test(ua)
              ? "Script"
              : "Browser";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : null;
  const kind = /Mobile|iPhone|Android/.test(ua) ? "mobile" : "desktop";
  return { device: os ? `${browser} on ${os}` : browser, kind };
}

export type OriginEnv = {
  appUrl?: string;
  vercelProdUrl?: string;
  nodeEnv?: string;
  headerOrigin?: string | null;
  forwardedHost?: string | null;
  forwardedProto?: string | null;
  host?: string | null;
};

const DEV_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function parseCanonicalUrl(raw: string | undefined, requireHttps: boolean): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (requireHttps && url.protocol !== "https:") return null;
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical site origin for OAuth redirects.
 * Uses APP_URL (or VERCEL_PROJECT_PRODUCTION_URL) first and never trusts
 * request Host or Origin headers in production.
 */
export function resolveOrigin(env: OriginEnv): string {
  const isProd = env.nodeEnv === "production";
  const fromAppUrl = parseCanonicalUrl(env.appUrl, isProd);
  if (fromAppUrl) return fromAppUrl;

  if (env.vercelProdUrl?.trim()) {
    const host = env.vercelProdUrl.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    const fromVercel = parseCanonicalUrl(`https://${host}`, true);
    if (fromVercel) return fromVercel;
  }

  if (!isProd) {
    const rawHost = env.forwardedHost ?? env.host;
    const proto = env.forwardedProto === "https" ? "https" : "http";
    for (const candidate of [env.headerOrigin, rawHost ? `${proto}://${rawHost}` : null]) {
      if (!candidate) continue;
      try {
        const url = new URL(candidate);
        if ((url.protocol === "http:" || url.protocol === "https:") && DEV_HOSTS.has(url.hostname)) {
          return url.origin;
        }
      } catch {
        // Ignore malformed dev headers.
      }
    }
    return "http://localhost:3000";
  }

  throw new Error("APP_URL or VERCEL_PROJECT_PRODUCTION_URL must be configured in production.");
}
