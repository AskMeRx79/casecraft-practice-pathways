import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { DRAFT_BADGE } from "@/lib/topics";
import { AI_VOICE_LABEL, VOICE_RELEASE, clipUrl, narrationText, voiceClips, voiceGovernance } from "@/lib/voice";
import { lipidCases } from "@/lib/lipid-cases";
import { clinicalTechniques } from "@/lib/clinical-techniques";
import { ListenButton } from "@/components/ListenButton";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
beforeEach(() => { h.saved = undefined; });

describe("voice clips stay in step with the on-screen text", () => {
  it("every patient clip matches its case's current opening line (regenerate the clip if the text changes)", () => {
    const patients = voiceClips.filter((c) => c.kind === "patient");
    expect(patients).toHaveLength(6);
    for (const c of patients) {
      const kase = lipidCases.find((k) => `case:${k.id}` === c.id);
      expect(kase, c.id).toBeDefined();
      expect(c.matches, c.id).toBe(kase!.opening);
    }
  });
  it("the Seated BP narration matches the card's current title and steps", () => {
    const t = clinicalTechniques.find((x) => x.id === "seated")!;
    expect(voiceClips.find((c) => c.id === "technique:seated")!.matches).toBe(narrationText(t.title, t.steps));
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
