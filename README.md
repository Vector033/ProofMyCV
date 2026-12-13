# ProofMyCV

AI resume writers routinely invent metrics and tools you never used. ProofMyCV stores a **fact bank** of what you actually built, maps each job posting against it, and runs deterministic code checks so no bullet can be saved unless every number and technology traces back to a cited fact.

**Live:** https://proofmycv.vercel.app (redirects from `factfit-five.vercel.app`) · **[▶ Watch 16s Feature Showcase (1920×1080)](docs/demo/proofmycv-showcase.mp4)** · Click **Try Live Demo** on `/` (or **Try the demo account** on `/login`) to explore a shared fictional fact bank with no sign-up.

| Landing page with live guard demo | Bullet studio: traceable vs. blocked bullet |
|---|---|
| ![ProofMyCV landing page](docs/screenshots/landing.png) | ![Bullet studio with a blocked bullet](docs/screenshots/bullet-studio.png) |
| **Job mapping and weighted fit score** | **Fact bank** |
| ![Application page with fit score](docs/screenshots/application.png) | ![Fact bank page](docs/screenshots/fact-bank.png) |
| **Try the guard: type a draft, see what fails** | **Pipeline diagram blocking an invented draft** |
| ![Guard sandbox on the landing page](docs/screenshots/guard-sandbox.png) | ![Pipeline diagram blocking an invented draft](docs/screenshots/pipeline.png) |
| **New application: text, link, poster & career track** | **Applications list with status and deadlines** |
| ![New application with three sources and career tracks](docs/screenshots/new-application.png) | ![Applications list filtered by status](docs/screenshots/applications.png) |
| **Status tracker and missing-skill quick-add** | **Import review: header, tech chips, GPAX** |
| ![Application status form and quick-add fact](docs/screenshots/application-status.png) | ![Resume import review screen](docs/screenshots/import-review.png) |
| **Date presets and click-to-add tech chips** | **Live resume preview with Education-first toggle** |
| ![Experience date presets and fact tech chips](docs/screenshots/fact-editing.png) | ![Live resume preview modal](docs/screenshots/resume-preview.png) |
| **Settings: security checklist and active devices** | **Settings: sign-in methods (email + Google)** |
| ![Security settings](docs/screenshots/settings-security.png) | ![Account settings](docs/screenshots/settings-account.png) |

<p>
  <img src="docs/screenshots/landing-mobile.png" alt="Landing page on mobile" width="240">
  <img src="docs/screenshots/application-mobile.png" alt="Application page on mobile" width="240">
</p>

Screenshots use the shared fictional demo account via `scripts/screenshots.mjs` (reduced motion, still frames); `import-review.png` and the two settings shots come from a throwaway local account deleted afterwards.

## Core workflow

1. **Fact bank:** Add work, projects, education, and activities manually, upload a `.docx`/`.pdf` resume (parsed in memory up to 2 MB, never stored), or import a public GitHub repository.
2. **Job intake:** Paste job text, fetch a posting URL (SSRF-guarded), or upload a job poster screenshot, and pick a career track to weight skills.
3. **Fit score & mapping:** View required (`×3`) and preferred (`×1`) coverage against your facts, plus one-click quick-add for missing skills you actually have.
4. **XYZ Bullet Studio & Fabrication Guard:** Start from facts as written or draft XYZ bullets with Gemini. Deterministic code (`src/lib/core/guard.ts`) checks fact citations, numbers/units/derived percentages, multipliers, and tool vocabulary live in the browser and again on the server before saving.
5. **Track, preview & export:** Track application status and deadlines, inspect the live light-sheet preview with an **Education first** toggle, and export a single-column, selectable-text A4 ATS PDF (`< 2.5 MB`).

## Measured eval

Tested across 60 fictional job-posting cases (30 tuning + 3 × 10 held-out sets) in [eval/README.md](eval/README.md):

| Benchmark | Measured result |
|---|---|
| Tuning set (30 cases) | **547 / 547** fabrications blocked · **90 / 90** faithful accepted |
| Blind `holdout3` (10 cases, scored once) | **164 / 172 (95.3%)** blocked · **24 / 30 (80.0%)** faithful accepted |
| Typhoon 2.5 30B stress test (`loose` prompt) | **25 / 25** invented/inflated claims blocked (`3` bait leaks before guard → **0** after) |
| Skill extraction & drafting (`v2` prompt) | **82.8%** Gemini vs **70.5%** rule-based required-skill recall · **75.0%** XYZ rate (human: `86.7%`) |

**Where the guard stops:** It checks tokens, numbers, units, and vocabulary—not semantic meaning—so same-number noun swaps (e.g., `"120 members"` → `"120 bookings"`, 7 of the 8 `holdout3` misses, flagged with a soft warning) and un-expanded or ambiguous acronyms can still slip through or be blocked; every bullet is reviewed before export.

## Security, edge performance & reliability

- **Static edge public routes & scoped proxy:** `/` and `/privacy` render statically on Vercel Edge; `src/proxy.ts` runs only on `/app/:path*`, `/login`, and `/auth/:path*` with a cookie short-circuit so anonymous traffic triggers zero serverless auth calls.
- **Keep-alive & cached health:** Weekly Vercel Cron (`0 3 * * 1` → `/api/cron/keepalive`) verifies constant-time `CRON_SECRET`, pings Postgres and Supabase Auth, purges `rate_limits` older than 48h, and refreshes the shared demo account. `/api/health` caches `200` responses at the edge (`public, s-maxage=60, stale-while-revalidate=300`).
- **Defense-in-depth:** Row-Level Security on the isolated `factfit` schema + `requireUser()` scoping in `src/lib/data.ts`; strict CSP/HSTS/`X-Frame-Options: DENY` headers (scoped `object-src 'self'` for inline PDFs, `X-Robots-Tag: noindex, nofollow` on non-prod previews); canonical `APP_URL` OAuth origin lock; socket-level DNS SSRF guard on job URLs; `<untrusted_*>` prompt-injection delimiters; HMAC-SHA256 Postgres rate limits; `src/app/robots.ts` disallowing 16 AI crawlers + Vercel Edge Firewall; and transparent `/privacy` disclosure with self-serve JSON export and account deletion.

## Stack & repo map

Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS v4 · Supabase Auth + Postgres (Drizzle ORM) · Google Gemini (`gemini-flash-lite-latest` / `gemini-flash-latest` with rule-based fallback) · `@react-pdf/renderer` · Vitest · Vercel (`sin1`).

```text
src/lib/core/      pure logic (guard, vocabulary, JD extraction, matching, layout)
src/lib/llm/       provider adapter + zod-validated prompts with <untrusted_*> fences
src/lib/data.ts    user-scoped data access layer
src/lib/pdf/       single-column A4 ATS PDF generator
src/app/app/       authenticated workspace (fact bank, applications, settings)
src/proxy.ts       cookie-gated session refresh for /app, /login, /auth
drizzle/           Postgres migrations (factfit schema, RLS enabled)
```

## Run locally

Requires Node 24+ and Docker Desktop. Set `GEMINI_API_KEY` in `.env.local` for LLM analysis/drafting (without it, deterministic rule-based extraction and fact-as-written bullets still run); set `GOOGLE_AUTH_ENABLED=true` to show Google sign-in.

```bash
npm install
npx supabase start          # starts local Postgres + Auth; copy printed keys to .env.local
npm run db:migrate
npm run seed:demo           # optional: seeds fictional demo account
npm run dev
```

```bash
npm test                    # unit tests + offline eval (547 tuning + held-out sets)
npm run lint && npm run typecheck
```
