// Learning packages sent from the Flexylen Consultation Scribe
// (https://github.com/AskMeRx79/flexylen-scribe). The scribe opens
// `<base>/import#flexylen-learning=<base64url JSON>`; the fragment never reaches a server,
// and the package is stored only in this browser's IndexedDB via the central store.

export interface KnowledgeGap { topic: string; why: string; guidance: string }
export interface TeachingQuestion { question: string; options: string[]; answer: number; explanation: string }
export interface ConsultationLearning {
  id: string;
  source: "flexylen-scribe";
  version: 1;
  createdAt: string;
  importedAt: string;
  consultationType: string;
  clinicianRole: string;
  title: string;
  tags: string[];
  cpd: { learned: string; knowledge: string; differently: string; evidence: string };
  knowledgeGaps: KnowledgeGap[];
  teachingCase: { title: string; setting: string; vignette: string; questions: TeachingQuestion[] };
}

export const LEARNING_HASH_KEY = "flexylen-learning";
const MAX_ENCODED_LENGTH = 200_000;

export type DecodeResult = { ok: true; learning: Omit<ConsultationLearning, "id" | "importedAt"> } | { ok: false; error: string };

const str = (v: unknown, max = 4000) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Reads a learning package from a URL hash such as `#flexylen-learning=...`. Never throws. */
export function decodeLearningHash(hash: string): DecodeResult {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const encoded = params.get(LEARNING_HASH_KEY);
  if (!encoded) return { ok: false, error: "No learning package was found in this link. Use “Send to PracticeLab” in the Consultation Scribe." };
  if (encoded.length > MAX_ENCODED_LENGTH) return { ok: false, error: "This learning package is too large to import." };
  let raw: unknown;
  try { raw = JSON.parse(fromBase64Url(encoded)); } catch { return { ok: false, error: "This link is damaged or incomplete, so the learning could not be read. Try sending it again from the scribe." }; }
  return parseLearning(raw);
}

/** Validates and normalises an untrusted package object. Text is kept as plain strings (never rendered as HTML). */
export function parseLearning(raw: unknown): DecodeResult {
  if (!raw || typeof raw !== "object") return { ok: false, error: "The learning package is not in the expected format." };
  const r = raw as any; // untrusted input: every field is checked below
  if (r.source !== "flexylen-scribe") return { ok: false, error: "This package did not come from the Flexylen Consultation Scribe." };
  if (r.version !== 1) return { ok: false, error: "This package was made by a newer version of the scribe. Please update PracticeLab." };
  const cpd = r.cpd && typeof r.cpd === "object" ? r.cpd : {};
  const learning = {
    source: "flexylen-scribe" as const,
    version: 1 as const,
    createdAt: !Number.isNaN(Date.parse(r.createdAt)) ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    consultationType: str(r.consultationType, 60),
    clinicianRole: str(r.clinicianRole, 120),
    title: str(r.title, 160) || "Learning from a consultation",
    tags: (Array.isArray(r.tags) ? r.tags : []).map((t: unknown) => str(t, 40)).filter(Boolean).slice(0, 8),
    cpd: { learned: str(cpd.learned), knowledge: str(cpd.knowledge), differently: str(cpd.differently), evidence: str(cpd.evidence) },
    knowledgeGaps: (Array.isArray(r.knowledgeGaps) ? r.knowledgeGaps : [])
      .filter((g: unknown) => g && typeof g === "object")
      .map((g: any) => ({ topic: str(g.topic, 200), why: str(g.why, 1000), guidance: str(g.guidance, 300) }))
      .filter((g: KnowledgeGap) => g.topic)
      .slice(0, 10),
    teachingCase: (() => {
      const tc = r.teachingCase && typeof r.teachingCase === "object" ? r.teachingCase : {};
      const questions = (Array.isArray(tc.questions) ? tc.questions : [])
        .filter((q: unknown) => q && typeof q === "object")
        .map((q: any) => ({
          question: str(q.question, 600),
          options: (Array.isArray(q.options) ? q.options : []).map((o: unknown) => str(o, 400)).filter(Boolean).slice(0, 6),
          answer: Number.isInteger(q.answer) ? q.answer : -1,
          explanation: str(q.explanation, 1500),
        }))
        .filter((q: TeachingQuestion) => q.question && q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length)
        .slice(0, 10);
      return { title: str(tc.title, 160), setting: str(tc.setting, 120), vignette: str(tc.vignette, 3000), questions };
    })(),
  };
  if (!Object.values(learning.cpd).some(Boolean)) return { ok: false, error: "The learning package has no CPD reflection in it." };
  return { ok: true, learning };
}

/** Stable identity so importing the same link twice does not create duplicates. */
export function learningId(l: Pick<ConsultationLearning, "createdAt" | "title">): string {
  return `scribe-${l.createdAt}-${l.title}`.replace(/[^\w-]+/g, "-").slice(0, 120);
}
