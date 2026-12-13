# CLAUDE.md — ProofMyCV Engineering & Agent Playbook

Project rules, architecture constraints, security standards, and agent workflow principles for **ProofMyCV** (https://proofmycv.vercel.app).

- **Communication:** Answer the owner in **Thai** (concise, direct, zero filler); keep code, commits, docs, and UI copy in **English**.
- **Release Gate:** Always ask before running `git push` or `vercel deploy --prod`. Never invent resume, portfolio, or benchmark metrics.

---

## 1. Product & Architecture Baseline

- **Core Problem:** Tailor a single-column, ATS-readable resume PDF to a target job description without letting an LLM fabricate metrics, outcomes, or technologies.
- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres + Auth, isolated `factfit` schema) · Drizzle ORM · `postgres.js` (transaction pooler, `prepare: false`) · Google Gemini (`gemini-flash-lite-latest` / `gemini-flash-latest` with deterministic rule-based fallbacks) · `@react-pdf/renderer` · Vitest · Vercel (`sin1`).
- **Deterministic Fabrication Guard (`src/lib/core/guard.ts`):** Every drafted bullet is verified in server code (numbers, units, percentages, multipliers, technology vocabulary, and fact citations) before it can be saved. Never weaken guard rules or change benchmark claims without re-running `npm run eval` and updating `eval/README.md` together.

---

## 2. Engineering & AI Agent Principles

1. **Plan First (`/grill-me` & 3-Layer Separation):** Resolve architectural trade-offs before writing code. Separate **Directives** (specs/rules), **Orchestration** (agent routing & review), and **Deterministic Execution** (typed code, migrations, tests, evals).
2. **Surgical Edits (`ponytail` discipline):** Make the smallest complete diff. Locate target lines before editing, reuse shared helpers (zero duplicate logic), and avoid full-file rewrites or boilerplate.
3. **Token & Context Hygiene (`caveman` + lean output):** Lead with the result, keep every file path, number, and error exact, and keep private session scratchpads (`HANDOFF.md`, local audits) out of version control.
4. **Multi-Model Division of Labor:** Use high-reasoning models for planning, security audits, and code review; delegate well-scoped implementation to fast execution models (e.g. Gemini 4 Hydrogen) on a feature branch; verify independently before merging.
5. **Self-Annealing Loop:** On any failure, inspect the root cause, apply a minimal patch, add a regression test, and verify the full suite before continuing.

---

## 3. Web Security, Privacy & Reliability Standards

Every new route, Server Action, or integration must satisfy these guardrails:

- **Zero-Pause Hosting Reliability:** Weekly Vercel Cron (`0 3 * * 1` in `vercel.json` → `GET /api/cron/keepalive`) authenticated via constant-time `CRON_SECRET` comparison (`src/lib/cron-auth.ts`) pings Postgres (`SELECT 1`) + Supabase Auth, purges stale `factfit.rate_limits` (> 48h), and refreshes the shared demo account (`seedDemoForUser`). Public readiness is exposed at `GET /api/health` (`public, s-maxage=60, stale-while-revalidate=300` on 200; `no-store` on 503; zero internal error leaks), while `src/proxy.ts` is scoped only to `/app/:path*`, `/login`, and `/auth/:path*` so `/` and `/privacy` stay static on the edge.
- **Defense-in-Depth Auth & Data Isolation:** RLS enabled on every `factfit.*` table with no public policies; every DAL query in `src/lib/data.ts` calls `requireUser()` and scopes by `userId` (never rely on `src/proxy.ts` alone).
- **HTTP Security Headers & Crawler Controls (`next.config.ts`, `src/app/robots.ts`):** `productionBrowserSourceMaps: false`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `HSTS`, `X-Robots-Tag: noindex, nofollow` on non-production previews, strict `Content-Security-Policy` (with `object-src 'self'` scoped only to `/app/applications/:id/pdf` for inline PDF viewing), and `robots.ts` blocking 16 AI crawlers plus `/app/`, `/api/`, `/auth/`, `/login`, and query-string URLs.
- **Origin & Redirect Safety:** Lock OAuth origins to canonical `APP_URL` / `VERCEL_PROJECT_PRODUCTION_URL` (`src/lib/site.ts`, `resolveOrigin()`), never trusting `Host`/`Origin` headers in production. Restrict post-login paths via `safeNext()` and external profile links via `safeProfileUrl()`.
- **SSRF & Upload Safety:** Validate job URLs at socket DNS lookup time and across every redirect (`src/lib/import/job-source.ts`), blocking loopback/RFC1918/link-local/cloud metadata IPs. Sniff upload magic bytes in memory with strict byte/page/zip-bomb caps (`src/lib/import/extract.ts`); never persist uploaded files to disk/object storage.
- **Prompt Injection Defense (`src/lib/llm/tasks.ts`):** Wrap all untrusted external text (JDs, resumes, READMEs, fact bank inputs) in escaped `<untrusted_*>` delimiters with explicit data-only system instructions, backed by `guard.ts` post-checks.
- **Abuse & Enumeration Control:** Postgres-backed fixed-window rate limits with HMAC-SHA256 hashed keys (`src/lib/rate-limit.ts`, no raw IPs/emails stored). Return uniform non-enumerating auth errors.
- **Honest Compliance (`/privacy`):** State concrete stored fields, AI usage (Google Gemini + `guard.ts`), named subprocessors (Vercel, Supabase, Google Gemini API, GitHub API), and self-serve JSON export / permanent deletion. Never make unverified legal claims.

---

## 4. UX/UI, Mobile Web & Copy Craft

- **Honesty Above Decoration:** Every metric shown on the site traces directly to `eval/README.md`; demo verdicts come live from `checkBullet()` (`src/lib/demo-drafts.ts`). No fake testimonials, filler badges, or unmeasured claims (`0% hallucination`, `100% verified`).
- **Design System (`src/app/globals.css`):** 60-30-10 Slate & Emerald precision (`--canvas`, `--ink`, `--hairline`, `--accent` strictly for verified states/focus, `--danger` strictly for guard blocks), 8pt spacing rhythm, WCAG AA ≥ 4.5:1 contrast, `tabular-nums` on numbers, no infinite decorative loops, static `prefers-reduced-motion` fallback.
- **Mobile-First Rules:** `font-size >= 16px` on touch inputs/selects/textareas (prevents iOS auto-zoom), `>= 44px` touch targets, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, `overscroll-behavior: contain` on scrollable dialogs/modals, `autoCapitalize="none"` + `spellCheck={false}` on email fields.
- **Humanizer Copy:** Write concrete, direct, active-voice copy; strip generic AI clichés (`seamlessly`, `elevate`, `unlock`, `leverage`).

---

## 5. Verification Checklist (Required Before Merge / Deploy)

```bash
npm run lint
npm run typecheck
npm test
npm run eval
npm run build
```

- Confirm eval scores remain intact on `eval set` and `holdout`–`holdout3`.
- Confirm `.vercelignore` and `.gitignore` exclude `.env*`, `client_secret*.json`, local audits, and scratch artifacts.
- Deploy to production only after explicit approval: `npx vercel@latest deploy --prod --yes`.
