import { describe, expect, it } from "vitest";
import { decodeLearningHash, learningId, parseLearning } from "@/lib/consultation-learning";

const pkg = {
  source: "flexylen-scribe", version: 1, createdAt: "2026-11-27T21:30:00.000Z",
  consultationType: "face to face", clinicianRole: "Clinical pharmacist (independent prescriber)",
  title: "Persistent cough in an ex-smoker — “café” test", tags: ["Respiratory"],
  cpd: { learned: "I learned…", knowledge: "NICE NG12", differently: "Ask about haemoptysis", evidence: "Audit" },
  knowledgeGaps: [{ topic: "Lung cancer referral", why: "Ex-smoker with 3-week cough", guidance: "NICE NG12" }],
  teachingCase: { title: "The cough", setting: "GP appointment", vignette: "A patient in their 50s…",
    questions: [
      { question: "Next step?", options: ["Antibiotics", "Chest X-ray", "Nothing", "CT"], answer: 1, explanation: "NG12" },
      { question: "Broken", options: ["Only one"], answer: 0, explanation: "dropped" },
    ] },
};

// Same encoding as the scribe: UTF-8 JSON → base64url without padding.
const encode = (o: unknown) => Buffer.from(JSON.stringify(o), "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

describe("consultation learning import", () => {
  it("decodes a scribe link, keeping non-ASCII text", () => {
    const r = decodeLearningHash(`#flexylen-learning=${encode(pkg)}`);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.learning.title).toContain("“café”");
    expect(r.learning.cpd.differently).toBe("Ask about haemoptysis");
    expect(r.learning.knowledgeGaps).toHaveLength(1);
  });

  it("drops malformed teaching questions", () => {
    const r = parseLearning(pkg);
    expect(r.ok && r.learning.teachingCase.questions.map((q) => q.question)).toEqual(["Next step?"]);
  });

  it("rejects missing, damaged and foreign packages with a readable error", () => {
    expect(decodeLearningHash("").ok).toBe(false);
    expect(decodeLearningHash("#flexylen-learning=%%%notbase64").ok).toBe(false);
    expect(decodeLearningHash(`#flexylen-learning=${encode({ ...pkg, source: "other" })}`).ok).toBe(false);
    expect(decodeLearningHash(`#flexylen-learning=${encode({ ...pkg, version: 2 })}`).ok).toBe(false);
    expect(parseLearning({ ...pkg, cpd: {} }).ok).toBe(false);
  });

  it("gives the same id to the same package so re-imports replace rather than duplicate", () => {
    const r = parseLearning(pkg);
    if (!r.ok) throw new Error("expected ok");
    expect(learningId(r.learning)).toBe(learningId(r.learning));
    expect(learningId(r.learning)).toMatch(/^scribe-/);
  });
});
