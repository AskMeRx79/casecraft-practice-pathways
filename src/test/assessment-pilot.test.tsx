import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, emptyCaseProgress, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { ASSESSMENT_PILOT_RELEASE, NO_FINDING, assessmentPassed, assessmentPilotFor, assessmentPilots, coachReplies, coachStages, coachSummary, modeLocked, outcomeLabel, pilotCase, reviewCase, reviewDecision, stageState } from "@/lib/assessment-pilot";
import { CaseRunner } from "@/components/CaseRunner";
import { VOICE_RELEASE, clipUrl, getClip } from "@/lib/voice";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const played: string[] = [];
beforeEach(() => { h.saved = undefined; played.length = 0; localStorage.clear(); vi.stubGlobal("Audio", class { src: string; constructor(src: string) { this.src = src; } play() { played.push(this.src); return Promise.resolve(); } pause() { /* no-op */ } }); });
const complex = hypertensionCases.find((c) => c.id === "complex")!;
const pilot = assessmentPilots["complex"]!;
const words = (t: string) => t.trim().split(/\s+/).length;

const pickMode = (name: RegExp) => { const change = screen.queryByRole("button", { name: "Change mode" }); if (change) fireEvent.click(change); fireEvent.click(screen.getByRole("radio", { name })); };
describe("Guided / Assessment pilot on case 4: content and pass rule", () => {
  it("every coached stage has exactly one key question, distractors, and real findings behind its useful items", () => {
    const c = pilotCase(complex, pilot);
    const stages = coachStages["complex"]!;
    expect(stages.map((s) => s.id)).toEqual(["ask", "medicines", "readings", "results"]);
    for (const st of stages) {
      expect(st.bank.filter((i) => i.kind === "key"), st.id).toHaveLength(1);
      expect(st.bank.filter((i) => i.kind === "distractor").length, st.id).toBeGreaterThanOrEqual(2);
      expect(st.bank[0]!.kind, `${st.id}: the key question must not be listed first`).not.toBe("key");
      for (const i of st.bank) {
        expect(i.response.length).toBeGreaterThan(20);
        if (i.kind === "distractor" || i.after || i.id === "ask:reason") expect(i.actionId).toBeUndefined(); else expect(c.actions.some((a) => a.id === i.actionId), i.id).toBe(true);
        // A follow-up is only offered once the patient has raised it, in the same stage
        if (i.after) expect(st.bank.some((x) => x.id === i.after), i.id).toBe(true);
      }
    }
    // The key questions are exactly the essential findings the decisions depend on
    for (const d of pilot.decisions) for (const e of pilot.essential[d.id]!) expect(stages.flatMap((s) => s.bank).some((i) => i.kind === "key" && i.actionId === e.id), e.id).toBe(true);
    expect(stageState(stages[0]!, ["ask:family", "ask:adherence"])).toMatchObject({ complete: true, unhelpful: 1 });
    expect(coachSummary("complex", ["ask:family", "ask:adherence"])).toEqual({ picks: 2, unhelpful: 1, keys: 4, keysFound: 1 });
  });
  it("is released to learners on every hypertension case (3 December 2026)", () => {
    expect(ASSESSMENT_PILOT_RELEASE).toEqual({ status: "approved", on: "2026-12-03" });
    expect(Object.keys(assessmentPilots)).toEqual(["complex", "foundation", "intermediate", "advanced", "first-prescription", "young-adult", "step-two", "ace-renal", "severe-bp", "pregnancy-planning", "frailty", "resistant-ckd", "amlodipine-oedema", "albuminuric-ckd", "supply-shortage", "pregnancy-26", "carehome-dysphagia", "context-black-48", "context-south-asian-48", "context-black-diabetes", "context-age-58", "context-albuminuria", "context-diabetes-liver"]);
    expect(assessmentPilotFor("complex", false)).toBe(pilot);
    expect(assessmentPilotFor("complex", true)).toBe(pilot);
  });
  it("one closing decision: four assessments in short, parallel wording, one best, each sourced", () => {
    expect(pilot.decisions).toHaveLength(1);
    const d = pilot.decisions[0]!;
    expect(d.prompt).toBe("What is your assessment?");
    expect(d.options.map((o) => o.text)).toEqual(["Resistant hypertension remains unconfirmed", "Confirmed resistant hypertension", "White-coat effect", "Suspected secondary hypertension"]);
    expect(d.options.filter((o) => o.quality === "best")).toHaveLength(1);
    for (const o of d.options) { expect(o.source).toBeTruthy(); expect(words(o.feedback), o.id).toBeLessThanOrEqual(50); expect(o.text).not.toMatch(/[:;]|because|not yet|\b(refer|stop|add|increase|arrange)\b/i); }
    expect(pilot.reflectionPrompt).toBe("Which finding shaped your decision?");
    expect(pilot.explainPrompt).toBe("What would you do next?");
  });
  it("defines essential findings per decision, each a real request with a reason", () => {
    const c = pilotCase(complex, pilot);
    for (const d of pilot.decisions) {
      const essential = pilot.essential[d.id]!;
      expect(essential.length).toBeGreaterThanOrEqual(2);
      for (const e of essential) { expect(c.actions.some((a) => a.id === e.id), e.id).toBe(true); expect(e.why.length).toBeGreaterThan(30); }
      expect([...d.requires].sort()).toEqual(essential.map((e) => e.id).sort());
    }
    expect(c.initialFacts.some((f) => f.label === "History")).toBe(false);
  });
  it("scores the decision and the use of evidence separately", () => {
    const all = ["adherence", "otc", "home"];
    const complete = reviewDecision(pilot, "c4-evidence", "a", all, "assessment", "otc");
    expect(complete).toMatchObject({ outcome: "correct-complete", decisionCorrect: true, decisionLabel: "BP decision correct", evidence: "used", evidenceLabel: "Evidence reviewed and used" });
    // More than one finding is defensible
    for (const id of all) expect(reviewDecision(pilot, "c4-evidence", "a", all, "assessment", id).evidence, id).toBe("used");
    // Opened everything but cited something the decision does not rest on, or nothing
    expect(reviewDecision(pilot, "c4-evidence", "a", [...all, "exam"], "assessment", "exam")).toMatchObject({ outcome: "correct-incomplete", evidence: "not-relevant" });
    expect(reviewDecision(pilot, "c4-evidence", "a", all, "assessment", NO_FINDING).evidence).toBe("not-relevant");
    // A cited finding only counts if it was actually opened
    expect(reviewDecision(pilot, "c4-evidence", "a", ["adherence", "home"], "assessment", "otc").evidence).toBe("insufficient");
    const skipped = reviewDecision(pilot, "c4-evidence", "a", ["adherence", "home"], "assessment", "adherence");
    expect(skipped).toMatchObject({ outcome: "correct-incomplete", label: "Decision correct · assessment incomplete", evidence: "insufficient" });
    expect(skipped.missed.map((m) => m.id)).toEqual(["otc"]);
    expect(reviewDecision(pilot, "c4-evidence", "b", all, "assessment", "otc")).toMatchObject({ outcome: "not-correct", decisionLabel: "BP decision not supported by the findings", evidence: "used" });
    // Coached mode has no cited finding: reviewing the essentials is enough
    expect(reviewDecision(pilot, "c4-evidence", "a", all, "guided")).toMatchObject({ outcome: "correct-complete", evidence: "reviewed" });
    expect(assessmentPassed([complete, skipped], pilot)).toBe(false);
    expect(outcomeLabel["correct-complete"]).toBe("Decision correct · assessment complete");
  });
  it("RELEASE TEST: correct classification with no findings opened is 'correct classification, insufficient evidence reviewed'", () => {
    const r = reviewDecision(pilot, "c4-evidence", "a", [], "assessment", NO_FINDING);
    expect(r.decisionLabel).toBe("BP decision correct");
    expect(r.evidenceLabel).toBe("Insufficient evidence reviewed");
    expect(r.outcome).toBe("correct-incomplete");
    expect(r.missed).toHaveLength(3);
  });
  it("assessment scores the first answer; a later retry does not change the score. The mode locks at the first action", () => {
    const at = "2026-11-30T10:00:00.000Z";
    const first = { decisionId: "c4-evidence", optionId: "b", sought: [] as string[], at, mode: "assessment" as const, cited: NO_FINDING };
    const retry = { decisionId: "c4-evidence", optionId: "a", sought: ["adherence", "otc", "home"], at, mode: "assessment" as const, cited: "otc" };
    const progress = { ...emptyCaseProgress(), mode: "assessment" as const, decisions: { "c4-evidence": "a" }, decisionRecords: [first, retry] };
    expect(reviewCase(pilot, progress)[0]).toMatchObject({ outcome: "not-correct", optionId: "b", attempts: 2 });
    expect(reviewCase(pilot, { ...progress, decisionRecords: [{ ...first, mode: "guided" as const }, { ...retry, mode: "guided" as const }] })[0]).toMatchObject({ outcome: "correct-complete", optionId: "a" });
    expect(modeLocked(emptyCaseProgress())).toBe(false);
    expect(modeLocked({ ...emptyCaseProgress(), revealed: ["exam"] })).toBe(true);
    expect(modeLocked({ ...emptyCaseProgress(), coachPicks: ["ask:family"] })).toBe(true);
  });
});

describe("Patient voice in the coached consultation (draft)", () => {
  it("every question said to the patient has a first-person reply and a matching clip; checks and results have none", () => {
    const bank = coachStages["complex"]!.flatMap((s) => s.bank);
    // The opening question keeps its reply with the item, not in coachReplies
    const spoken = bank.filter((i) => i.say && i.id !== "ask:reason");
    expect(getClip("coach:complex:ask:reason")?.matches).toBe(bank.find((i) => i.id === "ask:reason")!.say);
    expect(spoken.map((i) => i.id).sort()).toEqual(Object.keys(coachReplies).sort());
    expect(spoken).toHaveLength(11);
    // Helpful and unhelpful questions are both voiced
    expect(new Set(spoken.map((i) => i.kind))).toEqual(new Set(["key", "useful", "distractor"]));
    for (const i of spoken) {
      expect(i.say, i.id).toMatch(/\b(I|my|I’m|I’d)\b/i);
      expect(words(i.say!), i.id).toBeLessThanOrEqual(32);
      const clip = getClip(`coach:complex:${i.id}`);
      expect(clip?.matches, i.id).toBe(i.say);
      expect(clipUrl(clip!), i.id).toBeTruthy();
      expect(clip!.voice).toBe(getClip("case:complex")!.voice);
    }
    for (const id of ["med:repeat", "obs:repeat", "obs:home", "obs:standing", "obs:legs", "res:cxr", "res:bloods", "res:lipids"]) expect(bank.find((i) => i.id === id)!.say, id).toBeUndefined();
    expect(VOICE_RELEASE.status).toBe("draft");
  });
});

describe("Guided / Assessment pilot on case 4: the learner's path", () => {
  const start = async () => { asRole("supervisor"); const r = render(<AppProvider><CaseRunner c={complex} /></AppProvider>); await screen.findByRole("heading", { name: complex.title }); return r; };
  it("learners do not get the pilot", async () => {
    asRole("learner");
    const r = render(<AppProvider><CaseRunner c={{ ...complex }} /></AppProvider>);
    await screen.findByRole("heading", { name: /not open yet|When the Numbers/ });
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
  });
  it("coached is a clinic visit, one screen at a time: record, patient arrives, one stage per screen, then the decision", async () => {
    const r = await start();
    // The case opens straight into Coached: no mode cards in the way, with the other modes one tap away
    // One way through: there is no mode to choose
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
    expect(r.container.querySelector("[data-case-mode]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Change mode" })).toBeNull();
    const step = () => r.container.querySelector("[data-coached-block]")!.getAttribute("data-coach-step");
    const stage = (id: string) => r.container.querySelector(`[data-coach-stage='${id}']`) as HTMLElement;
    // 1. The record: what is prescribed, the last result and the letter. Nothing can be asked yet
    expect(step()).toBe("record");
    expect(r.container.querySelector("[data-coach-progress]")!.textContent).toBe("Step 1 of 7 · Record");
    const record = r.container.querySelector("[data-patient-record]") as HTMLElement;
    expect(r.container.querySelector("[data-appointment]")!.textContent).toMatch(/10:20.*Blood pressure review/);
    expect(within(record).getAllByRole("tab").map((t) => t.textContent)).toEqual(["Letters", "Results", "Medicines", "Observations"]);
    // A letter opens as a document with the sender, examination and recommendations for the practice
    fireEvent.click(within(record).getByRole("button", { name: /Cardiology clinic letter/ }));
    const letter = within(record).getByRole("article", { name: "Cardiology clinic letter" });
    for (const t of [/Cardiology Outpatients/, /Northfield General Hospital \(fictional\)/, /Simulated letter for training/, /Examination/, /Dr A\. Sample/]) expect(within(letter).getByText(t)).toBeVisible();
    expect(letter.querySelector("[data-letter-recommendations]")!.textContent).toMatch(/Recommendations for the GP practice.*optimise treatment in primary care/);
    fireEvent.click(within(letter).getByRole("button", { name: /All letters/ }));
    fireEvent.click(within(record).getByRole("tab", { name: "Medicines" }));
    expect(within(record).getByText("Ramipril 10 mg capsules")).toBeVisible();
    expect(record.textContent).not.toMatch(/ibuprofen/i);
    fireEvent.click(within(record).getByRole("tab", { name: "Results" }));
    expect(within(record).getByText(/eGFR 49/)).toBeVisible();
    expect(record.textContent).not.toMatch(/eGFR 38|5\.2/);
    fireEvent.click(within(record).getByRole("tab", { name: "Observations" }));
    expect(within(record).getByText(/Clinic BP 162\/90 mmHg/)).toBeVisible();
    expect(r.container.querySelector("[data-coached]")).toBeNull();
    expect(screen.queryByRole("button", { name: "Commit decision" })).toBeNull();
    // 2. She comes in and speaks, on her own screen
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    expect(step()).toBe("arrive");
    expect(played.at(-1)).toMatch(/htn-complex/);
    expect(screen.getByText(`“${complex.opening}”`)).toBeVisible();
    expect(r.container.querySelector("[data-patient-record]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    // 3. One stage per screen
    expect(step()).toBe("ask");
    expect(r.container.querySelector("[data-coach-stage='medicines']")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Next:/ })).toBeNull();
    // An unhelpful question gets an immediate response and does not move you on
    fireEvent.click(screen.getByRole("button", { name: "Does high blood pressure run in your family?" }));
    expect(within(stage("ask")).getByText("Not helpful here")).toBeVisible();
    // She answers an unhelpful question too, in her own words and voice, so the sound gives nothing away
    expect(within(stage("ask")).getByText("“My mum had it, yes. Most of my family do.”")).toBeVisible();
    expect(played.at(-1)).toMatch(/htn-complex-coach-ask-family/);
    // The coach gives a one-line verdict; the explanation is one tap away
    const why = within(stage("ask")).getByText(/does not explain why her blood pressure is high on three medicines/);
    expect(why).not.toBeVisible();
    fireEvent.click(within(stage("ask")).getByText("Why"));
    expect(why).toBeVisible();
    expect(screen.getByText("Find the key question to move on.")).toBeVisible();
    expect(r.container.querySelector("[data-coach-tally]")!.textContent).toBe("Key questions found: 0 of 4 · Questions asked: 1");
    // A second unhelpful pick offers a hint
    expect(screen.queryByRole("button", { name: /Show me the key question/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How long have you had high blood pressure?" }));
    expect(screen.getByRole("button", { name: /Show me the key question/ })).toBeVisible();
    // The key question answers, explains and offers the next screen
    fireEvent.click(screen.getByRole("button", { name: "How often do you manage to take each tablet?" }));
    expect(within(stage("ask")).getByText("Key question")).toBeVisible();
    expect(r.container.querySelector("[data-patient-reply='ask:adherence']")!.textContent).toMatch(/I skip the amlodipine when my ankles swell up/);
    expect(played.at(-1)).toMatch(/htn-complex-coach-ask-adherence/);
    expect(within(stage("ask")).getByText(/Stage complete, with 2 unhelpful picks\./)).toBeVisible();
    // Muting stops her voice; the words stay on screen
    fireEvent.click(screen.getByRole("button", { name: "Patient voice on" }));
    const before = played.length;
    fireEvent.click(screen.getByRole("button", { name: /Next: Check her medicines/ }));
    expect(step()).toBe("medicines");
    expect(r.container.querySelector("[data-coach-stage='ask']")).toBeNull();
    // The record can be reopened at any point
    fireEvent.click(screen.getByRole("button", { name: "Patient record" }));
    expect(r.container.querySelector("[data-patient-record]")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hide record" }));
    fireEvent.click(screen.getByRole("button", { name: "Do you take anything you buy yourself, such as painkillers?" }));
    expect(played).toHaveLength(before);
    expect(r.container.querySelector("[data-patient-reply='med:otc']")!.textContent).toMatch(/Only ibuprofen, for my knee/);
    fireEvent.click(screen.getByRole("button", { name: /Next: Check her readings/ }));
    fireEvent.click(screen.getByRole("button", { name: "Look at her home BP diary and how she measures" }));
    // A check is not something she says: no patient reply
    expect(r.container.querySelector("[data-patient-reply='obs:home']")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Next: Check results and causes/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check kidney function, potassium and sodium" }));
    // 4. Close the consultation: assessment, the finding that shaped it, and the plan, on one screen
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    expect(step()).toBe("decide");
    expect(r.container.querySelector("[data-coached]")).toBeNull();
    expect(screen.getByRole("heading", { name: "Close the consultation" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "What is your assessment?" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Patient record" })).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" }));
    // Only what was actually asked can be named as the finding
    const shaped = screen.getByRole("combobox", { name: "Finding that shaped your decision" });
    expect(within(shaped).getAllByRole("option").map((o) => o.textContent)).toEqual(["Choose from what you found", "Today’s clinic reading: 166/92 mmHg", "Does high blood pressure run in your family?", "How often do you manage to take each tablet?", "How long have you had high blood pressure?", "Do you take anything you buy yourself, such as painkillers?", "Look at her home BP diary and how she measures", "Check kidney function, potassium and sodium"]);
    fireEvent.change(shaped, { target: { value: "med:otc" } });
    expect(r.container.querySelector("[data-shaped-answer]")!.textContent).toMatch(/Only ibuprofen, for my knee/);
    // The plan and the safety-net advice are chosen by tapping; nothing has to be typed
    expect(screen.queryByLabelText("Your reasoning")).toBeNull();
    const plan = screen.getByRole("group", { name: "What would you do next?" });
    expect(within(plan).getAllByRole("checkbox")).toHaveLength(8);
    for (const name of ["Swap the ibuprofen for a safer painkiller", "Repeat kidney bloods (U&Es) this week", "Deal with the side effects behind her missed doses"]) fireEvent.click(within(plan).getByRole("checkbox", { name }));
    fireEvent.click(within(screen.getByRole("group", { name: "What do you tell the patient to look out for?" })).getByRole("checkbox", { name: "Come back if anything changes" }));
    expect(screen.getByLabelText("Note for your supervisor")).not.toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "Yes: start or change a medicine" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    // Straight to a short debrief: the decision, the consultation, and what to practise
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(within(debrief).getByRole("heading", { name: "Consultation debrief" })).toBeVisible();
    const card = (id: string) => debrief.querySelector(`[data-card='${id}']`) as HTMLElement;
    expect(card("decision").textContent).toBe("BP decision correctYou correctly kept resistant hypertension unconfirmed.");
    // She mentioned ankle swelling and the learner moved on
    expect(card("consultation").getAttribute("data-complete")).toBe("no");
    expect(card("consultation").textContent).toBe("Consultation incompleteThe patient mentioned ankle swelling. You moved on without exploring it.");
    expect(card("practise").textContent).toMatch(/Practise next.*Ask when it started, whether one or both legs are affected/);
    // The consultation score from the practice form: one line per criterion, 0 to 2
    const rubric = debrief.querySelector("[data-rubric]") as HTMLElement;
    const got = Object.fromEntries([...rubric.querySelectorAll("[data-rubric-row]")].map((x) => [x.getAttribute("data-rubric-row"), Number(x.getAttribute("data-rubric-score"))]));
    expect(got).toEqual({ concerns: 0, serious: 0, history: 1, documentation: 2, monitoring: 1, management: 2, "safety-netting": 1 });
    expect(rubric.querySelector("[data-rubric-total]")!.textContent).toBe("7 / 14");
    expect(within(rubric).getByText("Your safety-netting is thin or not specific.")).toBeVisible();
    // The detail is one tap away
    const evidence = debrief.querySelector("[data-review-evidence]") as HTMLElement;
    expect(within(evidence).getByText(/Clinical reasoning shown/)).not.toBeVisible();
    fireEvent.click(within(evidence).getByText("Review evidence"));
    expect(within(evidence).getByText(/Clinical reasoning shown/)).toBeVisible();
    const picked = evidence.querySelector("[data-picked='Your plan']") as HTMLElement;
    expect(picked.textContent).toMatch(/Swap the ibuprofen for a safer painkiller\. The ibuprofen raises blood pressure/);
    expect(picked.textContent).toMatch(/Also worth doing: arrange a week of structured home readings\./);
    expect(evidence.querySelector("[data-picked='Your safety-net advice']")!.textContent).toMatch(/Come back if anything changes\. Not specific/);
    expect(debrief.querySelector("[data-coach-summary]")!.textContent).toBe("You found 4 of 4 key questions in 6 picks, 2 of them unhelpful.");
    // Replaying and following up the ankle swelling makes the consultation complete
    fireEvent.click(within(screen.getByRole("list", { name: "Case steps" })).getByRole("button", { name: "Finish" }));
    fireEvent.click(screen.getByRole("button", { name: /Try this case again/ }));
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    expect(screen.queryByRole("button", { name: "Tell me more about the ankle swelling" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How often do you manage to take each tablet?" }));
    fireEvent.click(screen.getByRole("button", { name: "Tell me more about the ankle swelling" }));
    expect(r.container.querySelector("[data-patient-reply='ask:ankles']")!.textContent).toMatch(/Both ankles, and they’re worse by the evening/);
    fireEvent.click(screen.getByRole("button", { name: /Next: Check her medicines/ }));
    fireEvent.click(screen.getByRole("button", { name: "Do you take anything you buy yourself, such as painkillers?" }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Check her readings/ }));
    fireEvent.click(screen.getByRole("button", { name: "Look at her home BP diary and how she measures" }));
    fireEvent.click(screen.getByRole("button", { name: /Next: Check results and causes/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check kidney function, potassium and sodium" }));
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Confirmed resistant hypertension" }));
    fireEvent.click(screen.getByRole("radio", { name: "Yes: start or change a medicine" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    const second = screen.getByRole("region", { name: "Assessment debrief" });
    expect((second.querySelector("[data-card='decision']") as HTMLElement).getAttribute("data-correct")).toBe("no");
    expect(second.querySelector("[data-card='decision']")!.textContent).toMatch(/BP decision not supported.*You chose “Confirmed resistant hypertension”/);
    // Followed up the cue and asked the key questions, but named no finding
    expect((second.querySelector("[data-card='consultation']") as HTMLElement).getAttribute("data-complete")).toBe("yes");
    expect(second.querySelector("[data-card='practise']")!.textContent).toBe("Practise nextName the finding that shaped your decision.");
  // Two full consultations in one walk-through: allow for slower build machines (about 2 s locally, over 5 s in CI).
  }, 30000);
});
