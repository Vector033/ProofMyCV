import type { Metadata } from "next";
import Link from "next/link";
import { IconCheck } from "@/components/icons";

export const metadata: Metadata = {
  title: "Privacy & AI Notice",
  description: "What ProofMyCV stores, which services process your text, and how to export or delete your data.",
};

const SUBPROCESSORS = [
  {
    name: "Vercel (sin1, Singapore)",
    role: "Hosts the web app, server actions, and scheduled keep-alive jobs.",
  },
  {
    name: "Supabase (Postgres + Auth)",
    role: "Stores your profile, fact bank, applications, and sign-in sessions in an isolated schema.",
  },
  {
    name: "Google Gemini API",
    role: "Processes pasted job descriptions, job posters, parsed resume text, READMEs, and fact-bank items when you run an AI feature.",
  },
  {
    name: "GitHub API",
    role: "Called only when you explicitly submit a public repository URL to draft project facts.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="fluted-glass sticky top-0 z-50 border-b border-slate-200/80">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 rounded-md font-semibold tracking-tight">
            <span aria-hidden className="grid size-7 place-items-center rounded-md bg-slate-900 text-white">
              <IconCheck size={16} strokeWidth={2.75} className="text-emerald-400" />
            </span>
            <span className="text-base text-slate-900">
              ProofMy<span className="text-emerald-700">CV</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="btn-ghost min-h-11 px-3 text-sm">
              Overview
            </Link>
            <Link href="/login" className="btn-primary min-h-11 px-4">
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-[65ch] space-y-10">
          <header>
            <h1 className="display-heading text-3xl font-semibold text-slate-900 sm:text-4xl">
              Privacy, data &amp; AI disclosure
            </h1>
            <p className="body-prose mt-3 text-sm text-slate-600 sm:text-base">
              ProofMyCV is built to keep resume facts verifiable and data storage minimal. Here is what the app stores,
              how external services are used, and how to export or erase your records.
            </p>
          </header>

          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">What ProofMyCV stores</h2>
            <ul className="body-prose list-disc space-y-2 pl-5 text-sm text-slate-700">
              <li>
                <span className="font-medium text-slate-900">Account credentials:</span> your email address and sign-in
                provider (email/password or Google) managed through Supabase Auth.
              </li>
              <li>
                <span className="font-medium text-slate-900">Resume and application records:</span> the profile header,
                experiences, fact bank items, job descriptions, tailored bullets, and application statuses you save.
              </li>
              <li>
                <span className="font-medium text-slate-900">Rate-limit counters:</span> short-lived request counters
                keyed by HMAC-SHA256 hashes; raw IP addresses and email addresses are not stored in that table. Expired
                rows older than 48 hours are removed automatically.
              </li>
              <li>
                <span className="font-medium text-slate-900">Uploaded files:</span> uploaded{" "}
                <code className="font-mono text-xs">.docx</code>/<code className="font-mono text-xs">.pdf</code>{" "}
                resumes and job poster images are read in memory for extraction and are not saved to disk or object
                storage.
              </li>
            </ul>
          </section>

          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">How AI and the code guard work</h2>
            <p className="body-prose text-sm text-slate-700">
              When you trigger an AI action (job description analysis, poster transcription, resume parsing, GitHub
              README drafting, or bullet drafting), only the text or image needed for that step is sent to Google Gemini.
              If the API is unavailable or your daily limit is reached, local rule-based fallbacks handle extraction and
              parsing without calling an LLM.
            </p>
            <p className="body-prose text-sm text-slate-700">
              Before any drafted bullet can be saved, deterministic server code (<code className="font-mono text-xs">guard.ts</code>)
              checks that numbers, units, percentages, multipliers, and technology names appear in the facts you cited.
              It is a pattern and vocabulary check, not a guarantee of meaning, so you review every bullet before
              exporting a PDF.
            </p>
            <p className="body-prose text-sm text-slate-600">
              Do not enter real personal information into the shared demo account. Its data is public to anyone trying
              the demo and resets daily.
            </p>
          </section>

          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">Subprocessors</h2>
            <dl className="divide-y divide-slate-100 text-sm">
              {SUBPROCESSORS.map((s) => (
                <div key={s.name} className="py-3 first:pt-0 last:pb-0">
                  <dt className="font-medium text-slate-900">{s.name}</dt>
                  <dd className="mt-1 text-slate-600">{s.role}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card space-y-3 p-6">
            <h2 className="text-lg font-semibold text-slate-900">Export and deletion</h2>
            <p className="body-prose text-sm text-slate-700">
              Signed-in users can export all stored ProofMyCV records (email, profile header, experiences, facts, and
              applications) as a single JSON file from{" "}
              <Link href="/app/settings/data" className="font-medium text-emerald-700 underline underline-offset-2">
                Settings → Data
              </Link>
              .
            </p>
            <p className="body-prose text-sm text-slate-700">
              Deleting your data in{" "}
              <Link href="/app/settings/data" className="font-medium text-emerald-700 underline underline-offset-2">
                Settings → Data
              </Link>{" "}
              permanently deletes your ProofMyCV profile, experiences, facts, and applications in one database
              transaction and signs you out. Because the underlying Supabase Auth project is shared with sibling apps,
              the sign-in record itself is kept unless you remove it at the auth provider level; ProofMyCV schema rows
              cascade automatically if the auth user is deleted (<code className="font-mono text-xs">ON DELETE CASCADE</code>).
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-6 text-xs text-slate-500">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>ProofMyCV · Fact-checked resume tailoring</span>
          <Link href="/" className="text-slate-700 underline-offset-4 hover:text-slate-900 hover:underline">
            ← Back to overview
          </Link>
        </div>
      </footer>
    </div>
  );
}
