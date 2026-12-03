import { coachClips } from "@/lib/voice-clips-coach";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { DRAFT_BADGE } from "@/lib/topics";
import { AI_VOICE_LABEL, VOICE_RELEASE, clipUrl, monographNarration, narrationText, toSpoken, voiceClips, voiceGovernance } from "@/lib/voice";
import { drugMonographs, hypertensionCases } from "@/lib/data";
import { draftOpenings, openingFor, OPENINGS_RELEASE } from "@/lib/academy-cases";
import { lipidDialogue } from "@/lib/lipid-cases";
import { korotkoffSteps } from "@/lib/korotkoff";
import { lipidCases } from "@/lib/lipid-cases";
import { clinicalTechniques } from "@/lib/clinical-techniques";
import { ListenButton } from "@/components/ListenButton";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
beforeEach(() => { h.saved = undefined; });

describe("voice clips stay in step with the on-screen text", () => {
  it("every opening clip matches its case's current opening line (released or draft); regenerate if the text changes", () => {
    const openings = voiceClips.filter((c) => c.id.startsWith("case:"));
    expect(openings).toHaveLength(29);
    for (const c of openings) {
      const kase = [...lipidCases, ...hypertensionCases].find((k) => `case:${k.id}` === c.id);
      expect(kase, c.id).toBeDefined();
      expect(c.matches, c.id).toBe(kase!.draftOpening ?? kase!.opening);
    }
    expect(Object.keys(draftOpenings)).toHaveLength(19);
    expect(OPENINGS_RELEASE).toEqual({ status: "approved", on: "2026-11-29" });
    for (const k of hypertensionCases.slice(4)) { expect(k.opening, k.id).toBe(draftOpenings[k.id]); expect(k.draftOpening).toBeUndefined(); }
    expect(new Set(hypertensionCases.map((k) => k.opening)).size).toBe(23);
    const gated = openingFor("frailty", { status: "draft" });
    expect(gated.opening).toMatch(/safest for me/); expect(gated.draftOpening).toBe(draftOpenings["frailty"]);
  });
  it("every Lipids patient answer has a clip that matches the dialogue, and the dialogue is attached to its action", () => {
    let n = 0;
    for (const [caseId, acts] of Object.entries(lipidDialogue)) for (const [actionId, [, answer]] of Object.entries(acts)) {
      n++;
      expect(voiceClips.find((c) => c.id === `dialogue:${caseId}:${actionId}`)?.matches, `${caseId}:${actionId}`).toBe(answer);
      const a = lipidCases.find((k) => k.id === caseId)!.actions.find((x) => x.id === actionId)!;
      expect(a.transcript?.map((t) => t.who)).toEqual(["learner", "patient"]);
      expect(a.finding.length).toBeGreaterThan(10);
    }
    expect(n).toBe(16);
  });
  it("every examination card, the Korotkoff steps and every monograph has a narration that matches the current text", () => {
    for (const t of clinicalTechniques) expect(voiceClips.find((c) => c.id === `technique:${t.id}`)?.matches, t.id).toBe(narrationText(t.title, t.steps));
    expect(voiceClips.find((c) => c.id === "technique:korotkoff")?.matches).toBe(narrationText("Manual BP: hear the Korotkoff sounds", korotkoffSteps.map((s) => s.replaceAll("**", ""))));
    // Lercanidipine is text-only for now: no narration has been recorded for it
    const narrated = drugMonographs.filter((d) => d.id !== "lercanidipine");
    for (const d of narrated) expect(voiceClips.find((c) => c.id === `monograph:${d.id}`)?.matches, d.id).toBe(monographNarration(d));
    expect(voiceClips).toHaveLength(29 + 16 + coachClips.length + clinicalTechniques.length + 1 + narrated.length);
    expect(coachClips).toHaveLength(11 + 28 + 187 + 21 + 36);
  });
  it("spoken scripts say symbols and codes in words", () => {
    expect(toSpoken("Severe BP ≥180/120 mmHg | see NG136")).toBe("Severe BP at least 180 over 120 millimetres of mercury. see N G 1 3 6");
    expect(toSpoken("Measure both arms; repeat a >15 mmHg difference.")).toBe("Measure both arms; if they differ by more than 15 millimetres of mercury, repeat.");
    expect(toSpoken("if potassium ≤4.5")).toBe("if potassium 4.5 or below");
  });
  it("every clip is bundled, records its voice and model, and the pilot is draft", () => {
    for (const c of voiceClips) { expect(clipUrl(c), c.file).toBeTruthy(); expect(c.voice).not.toBe(""); expect(c.model).toBe("eleven_v4"); }
    expect(VOICE_RELEASE.status).toBe("draft");
    expect(voiceGovernance().status).toBe("draft");
  });
});

describe("Listen button", () => {
  const c = voiceClips[0];
  const show = async (text = c.matches) => { const r = render(<AppProvider><ListenButton clipId={c.id} text={text} /></AppProvider>); await act(async () => { await Promise.resolve(); }); return r; };
  it("learners do not get it while draft", async () => {
    asRole("learner");
    const r = await show();
    expect(r.container.querySelector("[data-listen]")).toBeNull();
  });
  it("educators get Listen, a speed control, the AI-voice label and the draft badge", async () => {
    asRole("supervisor");
    await show();
    expect(await screen.findByRole("button", { name: "Listen" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Playback speed 1×" })).toBeVisible();
    expect(screen.getByText(AI_VOICE_LABEL)).toBeVisible();
    expect(screen.getByText(DRAFT_BADGE)).toBeVisible();
  });
  it("fails safe: hidden if the on-screen text no longer matches the clip", async () => {
    asRole("supervisor");
    const r = await show(c.matches + " Edited.");
    expect(r.container.querySelector("[data-listen]")).toBeNull();
  });
});

describe("Patient dialogue", () => {
  it("shows the learner's question, the patient's answer with a Listen button (educator view) and the clinical note", async () => {
    asRole("supervisor");
    const { PatientDialogue } = await import("@/components/PatientDialogue");
    const kase = lipidCases.find((k) => k.id === "lipids-statin-intolerance")!;
    const a = kase.actions.find((x) => x.id === "symptoms")!;
    render(<AppProvider><PatientDialogue caseId={kase.id} action={a} /></AppProvider>);
    expect(await screen.findByText(/Tell me about the muscle symptoms/)).toBeVisible();
    expect(screen.getByText(/both my thighs and calves started aching/)).toBeVisible();
    expect(screen.getByText(/Clinical note:/)).toBeVisible();
    expect(screen.getByText(a.finding)).toBeVisible();
    expect(await screen.findByRole("button", { name: "Hear the answer" })).toBeVisible();
  });
});
