import type { ExperienceKind, Fact, JobAnalysis } from "./types";
import { mentions, normalizeTag } from "./vocab";

export const RESUME_SECTIONS: { kind: ExperienceKind; title: string }[] = [
  { kind: "job", title: "Experience" },
  { kind: "project", title: "Projects" },
  { kind: "education", title: "Education" },
  { kind: "activity", title: "Activities" },
];

export function orderedResumeSections(educationFirst: boolean) {
  return educationFirst
    ? [...RESUME_SECTIONS.filter((x) => x.kind === "education"), ...RESUME_SECTIONS.filter((x) => x.kind !== "education")]
    : RESUME_SECTIONS;
}

export function parseProfileLinks(links: string): string[] {
  return links
    .split(/\s*[·|,]\s*/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Returns a safe http(s) URL for a profile link, or null when the input uses
 * a disallowed scheme (such as javascript:, data:, vbscript:, file:) or is invalid.
 */
export function safeProfileUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Skills from the fact bank, with the ones the job asks for first. */
export function orderedSkills(facts: Fact[], analysis: JobAnalysis) {
  const seen = new Set<string>();
  const all = facts
    .flatMap((f) => f.tech.flatMap(normalizeTag))
    .filter((t) => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()));
  const rank = (t: string) => {
    const i = analysis.requirements.findIndex((r) => mentions(t, r.name));
    if (i === -1) return 1000;
    return (analysis.requirements[i].importance === "required" ? 0 : 100) + i;
  };
  return all.sort((a, b) => rank(a) - rank(b)).slice(0, 24);
}
