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
        if (i.kind === "distractor") expect(i.actionId).toBeUndefined(); else expect(c.actions.some((a) => a.id === i.actionId), i.id).toBe(true);
      }
    }
    // The key questions are exactly the essential findings the decisions depend on
    for (const d of pilot.decisions) for (const e of pilot.essential[d.id]!) expect(stages.flatMap((s) => s.bank).some((i) => i.kind === "key" && i.actionId === e.id), e.id).toBe(true);
    expect(stageState(stages[0]!, ["ask:family", "ask:adherence"])).toMatchObject({ complete: true, unhelpful: 1 });
    expect(coachSummary("complex", ["ask:family", "ask:adherence"])).toEqual({ picks: 2, unhelpful: 1, keys: 4, keysFound: 1 });
  });
  it("is a draft pilot on case 4 only; learners keep the current case", () => {
    expect(ASSESSMENT_PILOT_RELEASE.status).toBe("draft");
    expect(Object.keys(assessmentPilots)).toEqual(["complex"]);
    expect(assessmentPilotFor("complex", false)).toBeUndefined();
    expect(assessmentPilotFor("complex", true)).toBe(pilot);
  });
  it("decision 1 classifies and decision 2 acts: distinct options of similar length, one best each, sourced", () => {
    const [d1, d2] = pilot.decisions;
    expect(d1!.prompt).toBe("Which classification is best supported at this point?");
    expect(d2!.prompt).toBe("What do you do next?");
    for (const d of pilot.decisions) {
      expect(d.options.filter((o) => o.quality === "best")).toHaveLength(1);
      const lengths = d.options.map((o) => words(o.text));
      expect(Math.max(...lengths) - Math.min(...lengths), d.id).toBeLessThanOrEqual(8);
      for (const o of d.options) { expect(o.source).toBeTruthy(); expect(words(o.feedback), `${d.id}/${o.id}`).toBeLessThanOrEqual(50); }
    }
    // Decision 1 names four different conclusions, none of them an action
    // Neutral, parallel wording: no option gives itself away by length or by carrying its own reason
    expect(d1!.options.map((o) => o.text)).toEqual(["Resistant hypertension remains unconfirmed", "Resistant hypertension is confirmed", "White-coat hypertension is the best explanation", "Secondary hypertension is the best explanation"]);
    for (const o of d1!.options) expect(o.text).not.toMatch(/[:;]|because|not yet/i);
    for (const o of d1!.options) expect(o.text).not.toMatch(/\b(refer|stop|add|increase|arrange)\b/i);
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
    expect(complete).toMatchObject({ outcome: "correct-complete", decisionCorrect: true, decisionLabel: "Classification correct", evidence: "used", evidenceLabel: "Evidence reviewed and used" });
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
    expect(reviewDecision(pilot, "c4-evidence", "b", all, "assessment", "otc")).toMatchObject({ outcome: "not-correct", decisionLabel: "Classification not supported by the findings", evidence: "used" });
    expect(reviewDecision(pilot, "c4-action", "a", ["bloods", "otc", "adherence"], "assessment", "bloods").decisionLabel).toBe("Action correct");
    // Coached mode has no cited finding: reviewing the essentials is enough
    expect(reviewDecision(pilot, "c4-evidence", "a", all, "guided")).toMatchObject({ outcome: "correct-complete", evidence: "reviewed" });
    expect(assessmentPassed([complete, skipped], pilot)).toBe(false);
    expect(outcomeLabel["correct-complete"]).toBe("Decision correct · assessment complete");
  });
  it("RELEASE TEST: correct classification with no findings opened is 'correct classification, insufficient evidence reviewed'", () => {
    const r = reviewDecision(pilot, "c4-evidence", "a", [], "assessment", NO_FINDING);
    expect(r.decisionLabel).toBe("Classification correct");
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
    const spoken = bank.filter((i) => i.say);
    expect(spoken.map((i) => i.id).sort()).toEqual(Object.keys(coachReplies).sort());
    expect(spoken).toHaveLength(10);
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
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
    expect(r.container.querySelector("[data-case-mode]")!.getAttribute("data-case-mode")).toBe("guided");
    expect(screen.getByRole("button", { name: "Change mode" })).toBeVisible();
    const step = () => r.container.querySelector("[data-coached-block]")!.getAttribute("data-coach-step");
    const stage = (id: string) => r.container.querySelector(`[data-coach-stage='${id}']`) as HTMLElement;
    // 1. The record: what is prescribed, the last result and the letter. Nothing can be asked yet
    expect(step()).toBe("record");
    expect(r.container.querySelector("[data-coach-progress]")!.textContent).toBe("Step 1 of 6 · Record");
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
    // 4. The decision on its own screen
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    expect(step()).toBe("decide");
    expect(r.container.querySelector("[data-coached]")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" }));
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeEnabled();
    expect(r.container.querySelector("[data-justification]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect((r.container.querySelector("[data-assessment-verdict]") as HTMLElement).getAttribute("data-assessment-verdict")).toBe("correct-complete");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    // Decision 2: she is already in the room, so it goes straight to its stage
    expect(step()).toBe("results");
    expect(r.container.querySelector("[data-coach-progress]")!.textContent).toBe("Step 1 of 2 · Check results and causes");
    fireEvent.click(screen.getByRole("button", { name: "Check kidney function, potassium and sodium" }));
    fireEvent.click(screen.getByRole("button", { name: /Go to the decision/ }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(within(debrief).getByText("Coached mode (with feedback at each step)")).toBeVisible();
    expect(debrief.querySelector("[data-coach-summary]")!.textContent).toBe("You found 4 of 4 key questions in 6 picks, 2 of them unhelpful.");
  });
  const openD1 = () => {
    fireEvent.click(screen.getByRole("button", { name: "Explore missed doses without judgement" }));
    fireEvent.click(screen.getByRole("tab", { name: "Medicines" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask explicitly about OTC analgesics" }));
    fireEvent.click(screen.getByRole("tab", { name: "Observations" }));
    fireEvent.click(screen.getByRole("button", { name: "Inspect variable home BP and device technique" }));
  };
  it("assessment gives no clues: no Advisor, no suggestions, no examination teaching, findings all shown alike; the task is in view at the top", async () => {
    const r = await start();
    pickMode(/^Assessment/);
    // The mode cards collapse to one line
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
    expect(r.container.querySelector("[data-case-mode]")!.textContent).toMatch(/Assessment mode.*first answer is scored/);
    expect(screen.queryByRole("button", { name: "Advisor" })).toBeNull();
    expect(r.container.querySelector("[data-coached-block]")).toBeNull();
    expect(r.container.querySelector("[data-suggested]")).toBeNull();
    expect(screen.queryByText(/Before committing, request:/)).toBeNull();
    // Brief: opening line, clinic BP, current treatment, the question and a jump link
    const brief = r.container.querySelector("[data-case-brief]") as HTMLElement;
    expect(brief.textContent).toContain(complex.opening);
    for (const f of pilotCase(complex, pilot).initialFacts) expect(brief.textContent).toContain(f.value);
    expect(within(brief).getByText("Which classification is best supported at this point?")).toBeVisible();
    expect(within(brief).getByRole("link", { name: /go to the answers/ })).toBeVisible();
    // Every opened finding is expanded and styled the same, essential or not
    openD1();
    fireEvent.click(screen.getByRole("tab", { name: "Examine" }));
    fireEvent.click(within(screen.getByRole("tablist").parentElement as HTMLElement).getAllByRole("button").filter((b) => !b.hasAttribute("role") && !(b as HTMLButtonElement).disabled)[0]!);
    const opened = [...r.container.querySelectorAll("details")].filter((d) => d.querySelector("summary")?.className.includes("text-navy"));
    expect(opened.length).toBeGreaterThanOrEqual(4);
    for (const d of opened) { expect(d.open).toBe(true); expect(d.className).not.toContain("destructive"); }
    expect(screen.queryByText(/Examination teaching/)).toBeNull();
  });
  it("the mode cannot be switched mid-attempt: it locks as soon as anything is opened", async () => {
    const r = await start();
    pickMode(/^Assessment/);
    // Before anything is opened the learner may still change their mind
    fireEvent.click(screen.getByRole("button", { name: "Change mode" }));
    expect(r.container.querySelector("[data-mode-chooser]")).not.toBeNull();
    pickMode(/^Assessment/);
    fireEvent.click(screen.getByRole("button", { name: "Explore missed doses without judgement" }));
    expect(screen.queryByRole("button", { name: "Change mode" })).toBeNull();
    expect(r.container.querySelector("[data-mode-locked]")!.getAttribute("data-mode-locked")).toBe("yes");
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
    // Starting again mid-case asks first, then clears the attempt and offers the modes again
    const ask = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "start again" }));
    expect(r.container.querySelector("[data-mode-chooser]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "start again" }));
    expect(ask).toHaveBeenCalledTimes(2);
    expect(r.container.querySelector("[data-mode-chooser]")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Call the patient in" })).toBeVisible();
  });
  it("RELEASE TEST in the app: right classification, nothing opened, then completed properly on a replay", async () => {
    const r = await start();
    pickMode(/^Assessment/);
    // Decision 1 with no findings opened: the answer is accepted, with no feedback until the debrief
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" }));
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeDisabled();
    expect(screen.getByText("Choose the finding that most influenced you.")).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: "I have not opened any findings" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect(r.container.querySelector("[data-assessment-verdict]")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Good choice" })).toBeNull();
    expect(screen.getByRole("heading", { name: "What do you do next?" })).toBeVisible();
    // Decision 2 done properly
    fireEvent.click(screen.getByText(/Look back at the consultation/));
    fireEvent.click(screen.getByRole("tab", { name: "Ask" }));
    fireEvent.click(screen.getByRole("button", { name: "Explore missed doses without judgement" }));
    fireEvent.click(screen.getByRole("tab", { name: "Medicines" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask explicitly about OTC analgesics" }));
    fireEvent.click(screen.getByRole("tab", { name: "Results" }));
    fireEvent.click(screen.getByRole("button", { name: "Check creatinine, eGFR, potassium and sodium" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Check creatinine, eGFR, potassium and sodium" }));
    fireEvent.change(screen.getByLabelText("Why this finding"), { target: { value: "eGFR has dropped, so the ibuprofen has to stop first." } });
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(debrief.getAttribute("data-assessment-debrief")).toBe("incomplete");
    expect(within(debrief).getByText("Assessment mode · scored on first answers")).toBeVisible();
    const d1 = debrief.querySelector("[data-decided='c4-evidence']") as HTMLElement;
    expect(d1.querySelector("[data-score='decision']")!.textContent).toBe("Classification correct");
    expect(d1.querySelector("[data-score='evidence']")!.textContent).toBe("Insufficient evidence reviewed");
    expect(d1.querySelector("[data-cited]")!.textContent).toBe("Finding you cited: none");
    expect(d1.textContent).toMatch(/Not opened: Ask explicitly about OTC analgesics\./);
    const d2 = debrief.querySelector("[data-decided='c4-action']") as HTMLElement;
    expect(d2.querySelector("[data-score='decision']")!.textContent).toBe("Action correct");
    expect(d2.querySelector("[data-score='evidence']")!.textContent).toBe("Evidence reviewed and used");
    // The feedback explains how the findings support the decision
    expect(within(d2).getByText("How the findings you opened support the decision")).toBeVisible();
    expect(d2.textContent).toMatch(/Check creatinine, eGFR, potassium and sodium \(the one you cited\)\. eGFR has fallen from 49 to 38/);
    expect(within(d2).getByText(/eGFR has dropped, so the ibuprofen has to stop first\./)).toBeVisible();
    expect(debrief.querySelectorAll("[data-essential='missed']")).toHaveLength(3);
    // The debrief is three tabs; the result shows first
    expect(within(debrief).getByRole("heading", { name: "What you decided" })).toBeVisible();
    for (const [tab, name] of [["What you checked", "What you checked"], ["Explain it", "How you would explain it"]]) { fireEvent.click(within(debrief).getByRole("tab", { name: tab })); expect(within(debrief).getByRole("heading", { name })).toBeVisible(); expect(within(debrief).queryByRole("heading", { name: "What you decided" })).toBeNull(); }
    fireEvent.click(within(debrief).getByRole("tab", { name: "Your result" }));
    // Advisor returns once the attempt is over
    expect(screen.getByRole("button", { name: "Advisor" })).toBeVisible();
    // Replay (on the Finish page) and complete it with the relevant findings
    fireEvent.click(within(screen.getByRole("list", { name: "Case steps" })).getByRole("button", { name: "Finish" }));
    fireEvent.click(screen.getByRole("button", { name: /Replay/ }));
    pickMode(/^Assessment/);
    openD1();
    fireEvent.click(screen.getByRole("radio", { name: "Resistant hypertension remains unconfirmed" }));
    fireEvent.click(screen.getByRole("radio", { name: "Ask explicitly about OTC analgesics" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    fireEvent.click(screen.getByText(/Look back at the consultation/));
    fireEvent.click(screen.getByRole("tab", { name: "Results" }));
    fireEvent.click(screen.getByRole("button", { name: "Check creatinine, eGFR, potassium and sodium" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Explore missed doses without judgement" }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    const done = screen.getByRole("region", { name: "Assessment debrief" });
    expect(done.getAttribute("data-assessment-debrief")).toBe("complete");
    const c1 = done.querySelector("[data-decided='c4-evidence']") as HTMLElement;
    expect(c1.querySelector("[data-assessment-verdict]")!.getAttribute("data-assessment-verdict")).toBe("correct-complete");
    expect(c1.textContent).toMatch(/Ask explicitly about OTC analgesics \(the one you cited\)\. Regular ibuprofen raises blood pressure/);
    expect(c1.textContent).toMatch(/She misses about three doses a week/);
  });
});
