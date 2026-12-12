import { describe, expect, it } from "vitest";
import { describeAgent, resolveOrigin, safeNext } from "./auth-utils";
import { verifyCronAuth } from "./cron-auth";
import { passwordProblem, passwordRules } from "./password";

describe("safeNext", () => {
  it("keeps local paths", () => {
    expect(safeNext("/app/settings?linked=google")).toBe("/app/settings?linked=google");
  });
  it("rejects other sites and protocol-relative URLs", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null]) {
      expect(safeNext(bad)).toBe("/app");
    }
  });
});

describe("describeAgent", () => {
  it("names common browsers and systems", () => {
    expect(
      describeAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36"),
    ).toEqual({ device: "Chrome on Windows", kind: "desktop" });
    expect(
      describeAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"),
    ).toEqual({ device: "Safari on iOS", kind: "mobile" });
    expect(describeAgent("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/141.0 Safari/537.36 Edg/141.0").device).toBe(
      "Edge on Windows",
    );
    expect(describeAgent("node").device).toBe("Script");
    expect(describeAgent(null).device).toBe("Unknown device");
  });
});

describe("password rules", () => {
  it("accepts a long mixed password", () => {
    expect(passwordProblem("Doi-Suthep-2027z", "alex@example.com")).toBeNull();
  });
  it("explains the first broken rule", () => {
    expect(passwordProblem("short1", "a@b.co")).toMatch(/10 characters/);
    expect(passwordProblem("onlyletterslong", "a@b.co")).toMatch(/letters and numbers/i);
    expect(passwordProblem("alexdemo-2026-x", "alexdemo@example.com")).toMatch(/email/);
  });
  it("lists all three rules for the live checklist", () => {
    expect(passwordRules("").map((r) => r.ok)).toEqual([false, false, false]);
  });
});

describe("resolveOrigin", () => {
  it("locks to APP_URL in production and ignores spoofed headers", () => {
    expect(
      resolveOrigin({
        appUrl: "https://proofmycv.vercel.app/",
        vercelProdUrl: "other.vercel.app",
        nodeEnv: "production",
        headerOrigin: "https://evil.example",
        forwardedHost: "evil.example",
        host: "evil.example",
      }),
    ).toBe("https://proofmycv.vercel.app");
  });

  it("falls back to VERCEL_PROJECT_PRODUCTION_URL when APP_URL is unset", () => {
    expect(
      resolveOrigin({
        vercelProdUrl: "proofmycv.vercel.app",
        nodeEnv: "production",
        forwardedHost: "evil.example",
        host: "evil.example",
      }),
    ).toBe("https://proofmycv.vercel.app");
  });

  it("fails closed in production when no canonical env URL is configured", () => {
    expect(() =>
      resolveOrigin({
        appUrl: "http://proofmycv.vercel.app",
        nodeEnv: "production",
        headerOrigin: "https://evil.example",
        host: "evil.example",
      }),
    ).toThrow(/APP_URL/);
  });

  it("allows localhost fallback only in non-production and rejects external spoofed hosts", () => {
    expect(
      resolveOrigin({
        nodeEnv: "development",
        host: "localhost:3000",
      }),
    ).toBe("http://localhost:3000");

    expect(
      resolveOrigin({
        nodeEnv: "development",
        headerOrigin: "https://evil.example",
        forwardedHost: "evil.example",
        host: "evil.example",
      }),
    ).toBe("http://localhost:3000");
  });
});

describe("verifyCronAuth", () => {
  it("returns 503 when CRON_SECRET is missing or empty", () => {
    expect(verifyCronAuth("Bearer abc", undefined)).toEqual({ ok: false, status: 503 });
    expect(verifyCronAuth("Bearer abc", "")).toEqual({ ok: false, status: 503 });
  });

  it("returns 401 for missing, malformed, or mismatched tokens", () => {
    expect(verifyCronAuth(null, "secret-123")).toEqual({ ok: false, status: 401 });
    expect(verifyCronAuth("Basic secret-123", "secret-123")).toEqual({ ok: false, status: 401 });
    expect(verifyCronAuth("Bearer ", "secret-123")).toEqual({ ok: false, status: 401 });
    expect(verifyCronAuth("Bearer wrong", "secret-123")).toEqual({ ok: false, status: 401 });
    expect(verifyCronAuth("Bearer secret-124", "secret-123")).toEqual({ ok: false, status: 401 });
  });

  it("accepts a matching Bearer token", () => {
    expect(verifyCronAuth("Bearer secret-123", "secret-123")).toEqual({ ok: true });
  });
});
