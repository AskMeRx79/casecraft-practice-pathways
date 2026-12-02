import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, emptyCaseProgress, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { assessmentPilots, closePlan, closeSafetyNet, rubricNotAssessed, rubricScores, consultationCues, consultationSummary, bmi, bpTechnique, learnMore, patientRecords, coachResults, coachStages, dialogueOutcome, expectedBearing, neutralAnswer, neutralStages, pilotCase, reviewDialogue } from "@/lib/assessment-pilot";
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const played: string[] = [];
beforeEach(() => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role: "supervisor" }); played.length = 0; localStorage.clear(); vi.stubGlobal("Audio", class { src: string; volume = 1; constructor(src: string) { this.src = src; } play() { played.push(this.src); return Promise.resolve(); } pause() { /* no-op */ } }); });
const complex = hypertensionCases.find((c) => c.id === "complex")!;
const pilot = assessmentPilots["complex"]!;
const rec = (x: object) => ({ decisionId: "c4-evidence", optionId: "a", sought: [], at: "2026-12-01T10:00:00.000Z", mode: "assessment" as const, dialogue: true, ...x });

describe("Dialogue assessment (draft pilot): content and scoring", () => {
  it("stages are neutral: no reasoning in the names or intros", () => {
    const parts = neutralStages("complex", "c4-evidence");
    expect(parts.map((s) => s.title)).toEqual(["Consultation: part 1", "Consultation: part 2", "Consultation: part 3", "Consultation: part 4"]);
    for (const s of parts) expect(`${s.title} ${s.intro}`).not.toMatch(/adheren|medicine|tablet|reading|result|cause|kidney|key/i);
  });
  it("every item has a plain answer with no coaching in it", () => {
    const c = pilotCase(complex, pilot);
    for (const item of coachStages["complex"]!.flatMap((s) => s.bank)) {
      expect(item.say || item.result, item.id).toBeTruthy();
      expect(neutralAnswer(c, item), item.id).not.toMatch(/key question|useful|not helpful|rules out|you cannot|remember|worth|raises AKI|arrange|validate/i);
    }
    expect(Object.keys(coachResults)).toHaveLength(8);
  });
  it("key answers support the best option and weaken the others; an ambiguous finding is accepted either way", () => {
    expect(expectedBearing("complex", pilot, "c4-evidence", "a", "otc")).toBe("supports");
    expect(expectedBearing("complex", pilot, "c4-evidence", "b", "otc")).toBe("weakens");
    expect(expectedBearing("complex", pilot, "c4-evidence", "c", "home")).toBe("either");
    expect(expectedBearing("complex", pilot, "c4-evidence", "a", "symptoms")).toBeUndefined();
  });
  it("scores information gathering, classification and reasoning separately", () => {
    const keys = ["ask:adherence", "med:otc", "obs:home"];
    const full = reviewDialogue("complex", pilot, rec({ asked: keys, reasoning: [{ itemId: "med:otc", bearing: "supports" }] }));
    expect(full).toMatchObject({ classificationCorrect: true, reasoning: "shown" });
    expect(full.keysMissed).toEqual([]);
    expect(dialogueOutcome(full)).toBe("correct-complete");
    // Asking everything earns gathering credit only: no link, no reasoning credit
    const everything = coachStages["complex"]!.flatMap((s) => s.bank).map((i) => i.id);
    const all = reviewDialogue("complex", pilot, rec({ asked: everything, reasoning: [] }));
    expect(all.keysMissed).toEqual([]);
    expect(all.reasoning).toBe("not-shown");
    expect(dialogueOutcome(all)).toBe("correct-incomplete");
    expect(all.lowerRelevance.map((i) => i.id)).toEqual(["ask:family", "ask:duration", "ask:fourth", "med:repeat", "med:brand", "obs:repeat", "obs:legs", "res:cxr", "res:lipids"]);
    // Right answer, right link, but a key question missed
    const missed = reviewDialogue("complex", pilot, rec({ asked: ["ask:adherence", "obs:home"], reasoning: [{ itemId: "ask:adherence", bearing: "supports" }] }));
    expect(missed.keysMissed.map((i) => i.id)).toEqual(["med:otc"]);
    expect(missed.reasoning).toBe("shown");
    expect(dialogueOutcome(missed)).toBe("correct-incomplete");
    // A wrong direction, or leaning on a lower-relevance answer, is only partly shown
    expect(reviewDialogue("complex", pilot, rec({ asked: keys, reasoning: [{ itemId: "med:otc", bearing: "supports" }, { itemId: "obs:home", bearing: "weakens" }] })).reasoning).toBe("partly");
    expect(reviewDialogue("complex", pilot, rec({ asked: [...keys, "ask:family"], reasoning: [{ itemId: "med:otc", bearing: "supports" }, { itemId: "ask:family", bearing: "supports" }] })).reasoning).toBe("partly");
    // A link to something that was never asked does not count
    expect(reviewDialogue("complex", pilot, rec({ asked: ["ask:adherence"], reasoning: [{ itemId: "med:otc", bearing: "supports" }] })).reasoning).toBe("not-shown");
    // Wrong classification with sound reasoning about it
    const wrong = reviewDialogue("complex", pilot, rec({ optionId: "b", asked: keys, reasoning: [{ itemId: "med:otc", bearing: "weakens" }] }));
    expect(wrong).toMatchObject({ classificationCorrect: false, reasoning: "shown" });
    expect(dialogueOutcome(wrong)).toBe("not-correct");
    // Repeats and time are carried through, never scored
    expect(reviewDialogue("complex", pilot, rec({ asked: keys, repeats: ["med:otc"], seconds: 200, reasoning: [{ itemId: "med:otc", bearing: "supports" }] })).repeated.map((i) => i.id)).toEqual(["med:otc"]);
  });
});

describe("Coached consultation: observations and legacy attempts", () => {
  it("observations are optional: review the recorded reading, or measure with position, cuff and the cuff sounds, with feedback and help", async () => {
    const r = render(<AppProvider><CaseRunner c={complex} /></AppProvider>);
    await screen.findByRole("heading", { name: complex.title });
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    expect(r.container.querySelector("[data-observations]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Observations" }));
    const obs = r.container.querySelector("[data-observations]") as HTMLElement;
    fireEvent.click(within(obs).getByRole("button", { name: "Review the recorded reading" }));
    expect(obs.querySelector("[data-bp-recorded]")!.textContent).toMatch(/166\/92 mmHg/);
    fireEvent.click(within(obs).getByRole("button", { name: "Weigh and measure" }));
    expect(obs.querySelector("[data-body-result]")!.textContent).toBe("78 kg · 1.62 m · BMI 29.7");
    fireEvent.click(within(obs).getByRole("button", { name: "Measure now" }));
    expect(obs.querySelector("[data-korotkoff]")).toBeNull();
    fireEvent.click(within(obs).getByRole("radio", { name: /Sitting on the couch edge/ }));
    expect(within(obs).getByText("Try another")).toBeVisible();
    fireEvent.click(within(obs).getByRole("radio", { name: /In a chair/ }));
    fireEvent.click(within(obs).getByRole("radio", { name: /Large adult cuff/ }));
    expect(within(obs).getAllByText("✓ Right")).toHaveLength(2);
    expect(obs.querySelector("[data-korotkoff='embedded']")).not.toBeNull();
    expect(within(obs).getByText("Show me how")).toBeVisible();
  });
  it("an attempt started in a retired assessment mode still opens, and offers a fresh start in the coached consultation", async () => {
    h.saved = { ...(h.saved as object), cases: { complex: { ...emptyCaseProgress(), mode: "assessment", dialogue: true, coachPicks: ["ask:family"] } } };
    const r = render(<AppProvider><CaseRunner c={complex} /></AppProvider>);
    await screen.findByRole("heading", { name: complex.title });
    expect(r.container.querySelector("[data-case-mode]")!.textContent).toMatch(/This mode has been retired/);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    expect(r.container.querySelector("[data-case-mode]")).toBeNull();
    expect(screen.getByRole("button", { name: "Call the patient in" })).toBeVisible();
  });
  it("the BP technique is reported in the debrief with optional help, and Learn more offers two links with Finish now", () => {
    expect(bpTechnique("complex", undefined)).toBeUndefined();
    expect(bpTechnique("complex", { bpRecorded: true })).toBeUndefined();
    expect(bpTechnique("complex", { position: "chair", cuff: "standard", sys: 164, dia: 90 })).toMatchObject({ position: true, cuff: false, measured: true, reading: true, actual: "166/92" });
    expect(bpTechnique("complex", { position: "couch", cuff: "large", sys: 150, dia: 92 })).toMatchObject({ position: false, cuff: true, reading: false });
    expect(bmi({ weightKg: 78, heightM: 1.62 })).toBe(29.7);
    expect(learnMore["complex"]!.map((m) => m.source)).toEqual(["NICE", "British Heart Foundation"]);
    const letter = patientRecords["complex"]!.letters[0]!;
    expect(`${letter.address.join(" ")} ${letter.to}`).toMatch(/fictional.*fictional/);
    expect(letter.recommendations.length).toBeGreaterThanOrEqual(3);
  });
  it("a cue the patient raises must be followed up: ankle swelling left unexplored makes the consultation incomplete", () => {
    const keys = ["ask:adherence", "med:otc", "obs:home"];
    const review = (asked: string[]) => reviewDialogue("complex", pilot, rec({ asked, reasoning: [{ itemId: "med:otc", bearing: "supports" }] }));
    const moved = consultationSummary("complex", review(keys), keys);
    expect(moved).toMatchObject({ complete: false, gaps: ["The patient mentioned ankle swelling. You moved on without exploring it."] });
    expect(moved.practise[0]).toMatch(/Ask when it started, whether one or both legs are affected/);
    const explored = [...keys, "ask:ankles"];
    expect(consultationSummary("complex", review(explored), explored)).toEqual({ complete: true, gaps: [], practise: [] });
    // If she never mentioned it (adherence not asked), it is the missed question that is reported, not the cue
    const never = ["med:otc", "obs:home"];
    expect(consultationSummary("complex", review(never), never).gaps).toEqual(["You did not ask: How often do you manage to take each tablet?."]);
    expect(consultationCues["complex"]![0]).toMatchObject({ raisedBy: "ask:adherence", followUp: "ask:ankles" });
  });
  it("consultation rubric: each relevant criterion scored 0, 1 or 2 from what was asked and what was chosen, with no typing", () => {
    const score = (x: object) => Object.fromEntries(rubricScores("complex", pilot, rec(x))!.rows.map((r) => [r.id, r.score]));
    const link = [{ itemId: "med:otc", bearing: "supports" as const }];
    // A thorough consultation closed with a full, safe plan
    const full = rubricScores("complex", pilot, rec({ asked: ["ask:reason", "ask:adherence", "ask:symptoms", "med:otc", "med:reconcile", "res:lifestyle"], reasoning: link, planPicks: ["nsaid", "bloods", "home", "sideeffects"], netPicks: ["dizzy", "sick"] }))!;
    expect(full.rows.map((r) => r.score)).toEqual([2, 2, 2, 2, 2, 2, 2]);
    expect(full).toMatchObject({ total: 14, max: 14 });
    expect(full.rows.map((r) => r.id)).toEqual(["concerns", "serious", "history", "documentation", "monitoring", "management", "safety-netting"]);
    for (const r of full.rows) expect(["questions", "decision", "choices"]).toContain(r.basis);
    // Nothing asked or chosen, unsafe assessment
    expect(score({ optionId: "b", asked: [] })).toEqual({ concerns: 0, serious: 0, history: 0, documentation: 0, monitoring: 0, management: 0, "safety-netting": 0 });
    // Partial credit
    expect(score({ optionId: "c", asked: ["ask:adherence", "ask:ankles"], planPicks: ["bloods"], netPicks: ["vague"] })).toEqual({ concerns: 1, serious: 1, history: 1, documentation: 1, monitoring: 1, management: 1, "safety-netting": 1 });
    // The right assessment with an unsafe action in the plan is not safe management
    expect(score({ asked: [], reasoning: link, planPicks: ["nsaid", "bloods", "spiro"], netPicks: ["dizzy", "chest"] })).toMatchObject({ management: 0, monitoring: 1, "safety-netting": 2, documentation: 2 });
    // Saying no advice is needed scores nothing, whatever else is ticked
    expect(score({ asked: [], netPicks: ["dizzy", "sick", "none"] })["safety-netting"]).toBe(0);
    // A typed note never changes a score
    expect(score({ asked: [], plan: "Repeat bloods, home readings, call us if dizzy." })).toMatchObject({ monitoring: 0, "safety-netting": 0, documentation: 0 });
    expect(rubricScores("no-such-case", pilot, rec({}))).toBeUndefined();
    expect(rubricNotAssessed).toContain("Tidies the medication screen");
    // The lists mix right, weak and unsafe choices and do not open with a right one
    for (const list of [closePlan["complex"]!, closeSafetyNet["complex"]!]) { expect(new Set(list.map((o) => o.quality))).toEqual(new Set(["right", "weak", "unsafe"])); expect(list[0]!.quality).not.toBe("right"); for (const o of list) expect(o.why.length).toBeGreaterThan(20); }
  });
});
