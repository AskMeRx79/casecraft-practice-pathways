import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { assessmentPilots, bmi, bpTechnique, learnMore, patientRecords, coachResults, coachStages, dialogueOutcome, expectedBearing, neutralAnswer, neutralStages, pilotCase, reviewDialogue } from "@/lib/assessment-pilot";
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const played: string[] = [];
beforeEach(() => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role: "supervisor" }); played.length = 0; localStorage.clear(); vi.stubGlobal("Audio", class { src: string; volume = 1; constructor(src: string) { this.src = src; } play() { played.push(this.src); return Promise.resolve(); } pause() { /* no-op */ } }); });
const complex = hypertensionCases.find((c) => c.id === "complex")!;
const pilot = assessmentPilots["complex"]!;
const rec = (x: object) => ({ decisionId: "c4-evidence", optionId: "a", sought: [], at: "2026-12-01T10:00:00.000Z", mode: "assessment" as const, dialogue: true, ...x });

const pickMode = (name: RegExp) => { const change = screen.queryByRole("button", { name: "Change mode" }); if (change) fireEvent.click(change); fireEvent.click(screen.getByRole("radio", { name })); };
describe("Dialogue assessment (draft pilot): content and scoring", () => {
  it("stages are neutral: no reasoning in the names or intros, and earlier parts stay open for the later decision", () => {
    const d1 = neutralStages("complex", "c4-evidence"), d2 = neutralStages("complex", "c4-action");
    expect(d1.map((s) => s.title)).toEqual(["Consultation: part 1", "Consultation: part 2", "Consultation: part 3"]);
    expect(d2).toHaveLength(4);
    for (const s of d2) expect(`${s.title} ${s.intro}`).not.toMatch(/adheren|medicine|tablet|reading|result|cause|kidney|key/i);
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
    expect(all.lowerRelevance.map((i) => i.id)).toEqual(["ask:family", "ask:duration", "ask:fourth", "med:repeat", "med:brand", "obs:repeat", "obs:legs"]);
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

describe("Dialogue assessment (draft pilot): the learner's path", () => {
  const start = async () => { const r = render(<AppProvider><CaseRunner c={complex} /></AppProvider>); await screen.findByRole("heading", { name: complex.title }); pickMode(/^Dialogue assessment/); return r; };
  it("keeps the existing assessment available beside it", async () => {
    render(<AppProvider><CaseRunner c={complex} /></AppProvider>);
    await screen.findByRole("heading", { name: complex.title });
    fireEvent.click(screen.getByRole("button", { name: "Change mode" }));
    expect(screen.getAllByRole("radio").map((x) => x.textContent!.split(/(?=[A-Z][a-z]+ |The |Pick |No )/)[0])).toEqual(["Coached", "Dialogue assessment", "Assessment"]);
  });
  it("same dialogue, silent coach: no verdicts, no gating, neutral parts, answers in text with replay and volume", async () => {
    const r = await start();
    expect(r.container.querySelector("[data-case-mode]")!.textContent).toMatch(/Dialogue assessment.*coach is silent/);
    expect(screen.queryByRole("button", { name: "Advisor" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    expect(r.container.querySelector("[data-coach-progress]")!.textContent).toBe("Step 3 of 6 · Consultation: part 1");
    // The decision is reachable at once: nothing waits for the right question
    expect(screen.getByRole("button", { name: /Go to the decision/ })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Does high blood pressure run in your family?" }));
    const block = r.container.querySelector("[data-coached-block]") as HTMLElement;
    expect(within(block).getByText("“My mum had it, yes. Most of my family do.”")).toBeVisible();
    expect(played.at(-1)).toMatch(/coach-ask-family/);
    expect(within(block).getByRole("button", { name: "Hear it again" })).toBeVisible();
    expect(screen.getByLabelText("Patient voice volume")).toBeVisible();
    // Nothing tells the learner whether that was a good question
    expect(block.textContent).not.toMatch(/Not helpful|Key question|Useful|Stage complete|does not explain/);
    expect(r.container.querySelector("[data-item-kind]")).toBeNull();
    expect(screen.queryByRole("button", { name: /Show me the key question/ })).toBeNull();
    // Asking again is allowed and replays her answer
    fireEvent.click(screen.getByRole("button", { name: "Ask again: Does high blood pressure run in your family?" }));
    expect(played.filter((x) => /coach-ask-family/.test(x))).toHaveLength(2);
    // Parts can be visited in any order and revisited
    fireEvent.click(screen.getByRole("tab", { name: "Part 3" }));
    fireEvent.click(screen.getByRole("button", { name: "Look at her home BP diary and how she measures" }));
    expect(r.container.querySelector("[data-neutral-result='obs:home']")!.textContent).toMatch(/readings from 126\/76 to 174\/98/);
    fireEvent.click(screen.getByRole("tab", { name: "Part 1" }));
    expect(within(block).getByText("“My mum had it, yes. Most of my family do.”")).toBeVisible();
  });
  it("the answer is editable until Submit decision, then locked; the debrief gives three separate scores", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    fireEvent.click(screen.getByRole("button", { name: "Does high blood pressure run in your family?" }));
    fireEvent.click(screen.getByRole("button", { name: "How often do you manage to take each tablet?" }));
    fireEvent.click(screen.getByRole("tab", { name: "Part 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Do you take anything you buy yourself, such as painkillers?" }));
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    // Change of mind before submitting
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension is confirmed" }));
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" }));
    const panel = r.container.querySelector("[data-dialogue-reasoning]") as HTMLElement;
    // Only what was asked is offered, by the question asked, with the plain answer
    expect([...panel.querySelectorAll("[data-reason-item]")].map((x) => x.getAttribute("data-reason-item"))).toEqual(["ask:family", "ask:adherence", "med:otc"]);
    fireEvent.click(within(panel).getByRole("radio", { name: "Fairly sure" }));
    fireEvent.change(within(panel).getByLabelText("Further information wanted"), { target: { value: "A week of proper home readings." } });
    fireEvent.click(within(panel).getByRole("button", { name: /^Weakens my choice: Do you take anything/ }));
    fireEvent.click(within(panel).getByRole("button", { name: /^Supports my choice: Do you take anything/ }));
    expect(within(panel).getByRole("button", { name: /^Supports my choice: Do you take anything/ })).toHaveAttribute("aria-pressed", "true");
    // Back to the consultation and forward again without losing the answer
    fireEvent.click(screen.getByRole("button", { name: /Back to the consultation/ }));
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    expect(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    // Locked: no feedback yet, straight on to the next decision
    expect(r.container.querySelector("[data-assessment-verdict]")).toBeNull();
    expect(r.container.querySelector("[data-coach-progress]")!.textContent).toBe("Step 4 of 5 · Consultation: part 4");
    // Earlier parts are still open
    expect(screen.getByRole("tab", { name: "Part 1" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Check kidney function, potassium and sodium" }));
    expect(r.container.querySelector("[data-neutral-result='res:bloods']")!.textContent).toMatch(/eGFR 38 \(was 49\), potassium 5\.2/);
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Supports my choice: Check kidney function/ }));
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(within(debrief).getByText("Dialogue assessment · pilot")).toBeVisible();
    const d1 = debrief.querySelector("[data-decided='c4-evidence']") as HTMLElement;
    expect(d1.querySelector("[data-score='gathering']")!.textContent).toBe("Information gathering: 2 of 3 important questions asked");
    expect(d1.querySelector("[data-score='decision']")!.textContent).toBe("Classification correct");
    expect(d1.querySelector("[data-score='reasoning']")!.textContent).toBe("Clinical reasoning shown");
    expect(d1.querySelector("[data-assessment-verdict]")!.getAttribute("data-assessment-verdict")).toBe("correct-incomplete");
    expect(d1.querySelector("[data-missed]")!.textContent).toMatch(/Look at her home BP diary and how she measures/);
    expect(d1.querySelector("[data-lower-relevance]")!.textContent).toMatch(/“Does high blood pressure run in your family\?” Some may still matter for safety or rapport\./);
    expect(d1.querySelector("[data-repeated]")!.textContent).toBe("Repeated questions: none");
    expect(d1.querySelector("[data-time]")!.textContent).toMatch(/Time taken/);
    expect(d1.textContent).toMatch(/How sure you were: fairly sure/);
    expect(d1.textContent).toMatch(/A week of proper home readings\./);
    const d2 = debrief.querySelector("[data-decided='c4-action']") as HTMLElement;
    expect(d2.querySelector("[data-score='gathering']")!.textContent).toBe("Information gathering: 3 of 3 important questions asked");
    expect(d2.querySelector("[data-assessment-verdict]")!.getAttribute("data-assessment-verdict")).toBe("correct-complete");
  });
  it("observations are optional: review the recorded reading, or measure with position, cuff and the cuff sounds; nothing is compulsory", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    // The decision is available without touching the record or the observations
    expect(screen.getByRole("button", { name: /Go to the decision/ })).toBeEnabled();
    expect(r.container.querySelector("[data-observations]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Observations" }));
    const obs = r.container.querySelector("[data-observations]") as HTMLElement;
    fireEvent.click(within(obs).getByRole("button", { name: "Review the recorded reading" }));
    expect(obs.querySelector("[data-bp-recorded]")!.textContent).toMatch(/166\/92 mmHg/);
    fireEvent.click(within(obs).getByRole("button", { name: "Weigh and measure" }));
    expect(obs.querySelector("[data-body-result]")!.textContent).toBe("78 kg · 1.62 m · BMI 29.7");
    // Measuring asks for the position and the cuff before the cuff sounds; assessment gives no feedback or help
    fireEvent.click(within(obs).getByRole("button", { name: "Measure now" }));
    expect(obs.querySelector("[data-korotkoff]")).toBeNull();
    fireEvent.click(within(obs).getByRole("radio", { name: /Sitting on the couch edge/ }));
    fireEvent.click(within(obs).getByRole("radio", { name: /Large adult cuff/ }));
    expect(obs.querySelector("[data-korotkoff='embedded']")).not.toBeNull();
    expect(obs.textContent).not.toMatch(/Right|Try another|Show me how/);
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
});
