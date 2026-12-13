import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.supabase.co https://accounts.google.com",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  `connect-src 'self' https://*.supabase.co${isDev ? " http://127.0.0.1:54321 ws://127.0.0.1:* ws://localhost:*" : ""}`,
  "worker-src 'self' blob:",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy", value: csp },
  ...(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production"
    ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
    : []),
];

const pdfCsp = csp.replace("object-src 'none'", "object-src 'self'");

const nextConfig: NextConfig = {
  // Every page under /app is per-user and reads the session, so Cache
  // Components would add Suspense plumbing without caching anything useful.
  productionBrowserSourceMaps: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  serverExternalPackages: ["@react-pdf/renderer"],
  // Resume import posts a file of up to 2 MB (checked again in the action); the default cap is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // Inline PDF viewer in Chromium renders via an internal plugin object.
      { source: "/app/applications/:id/pdf", headers: [{ key: "Content-Security-Policy", value: pdfCsp }] },
    ];
  },
  // The app was called FactFit; its old address keeps working by sending people to the new one.
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "factfit-five.vercel.app" }], destination: "https://proofmycv.vercel.app/:path*", permanent: true }];
  },
};

export default nextConfig;
