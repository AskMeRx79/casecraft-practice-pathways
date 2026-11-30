import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { ASSESSMENT_PILOT_RELEASE, assessmentPassed, assessmentPilotFor, assessmentPilots, coachStages, coachSummary, outcomeLabel, pilotCase, reviewDecision, stageState } from "@/lib/assessment-pilot";
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
beforeEach(() => { h.saved = undefined; });
const complex = hypertensionCases.find((c) => c.id === "complex")!;
const pilot = assessmentPilots["complex"]!;
const words = (t: string) => t.trim().split(/\s+/).length;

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
    expect(d1!.prompt).toBe("What does the evidence so far support?");
    expect(d2!.prompt).toBe("What do you do next?");
    for (const d of pilot.decisions) {
      expect(d.options.filter((o) => o.quality === "best")).toHaveLength(1);
      const lengths = d.options.map((o) => words(o.text));
      expect(Math.max(...lengths) - Math.min(...lengths), d.id).toBeLessThanOrEqual(8);
      for (const o of d.options) { expect(o.source).toBeTruthy(); expect(words(o.feedback), `${d.id}/${o.id}`).toBeLessThanOrEqual(50); }
    }
    // Decision 1 names four different conclusions, none of them an action
    expect(d1!.options.map((o) => o.text.split(":")[0])).toEqual(["Not yet resistant hypertension", "Resistant hypertension", "White-coat effect", "Secondary hypertension"]);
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
  it("pass rule: a defensible decision AND the essential findings reviewed", () => {
    const all = ["adherence", "otc", "home"];
    expect(reviewDecision(pilot, "c4-evidence", "a", all, "assessment").outcome).toBe("correct-complete");
    const skipped = reviewDecision(pilot, "c4-evidence", "a", ["adherence", "home"], "assessment");
    expect(skipped.outcome).toBe("correct-incomplete");
    expect(skipped.label).toBe("Decision correct · assessment incomplete");
    expect(skipped.missed.map((m) => m.id)).toEqual(["otc"]);
    expect(reviewDecision(pilot, "c4-evidence", "b", all, "assessment").outcome).toBe("not-correct");
    expect(assessmentPassed([reviewDecision(pilot, "c4-evidence", "a", all, "assessment"), skipped], pilot)).toBe(false);
    expect(outcomeLabel["correct-complete"]).toBe("Decision correct · assessment complete");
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
  it("coached is the default: staged question bank, immediate response, next stage opens when the key question is found", async () => {
    const r = await start();
    expect(screen.getByRole("radio", { name: /^Coached/ })).toHaveAttribute("aria-checked", "true");
    const stage = (id: string) => r.container.querySelector(`[data-coach-stage='${id}']`) as HTMLElement;
    expect(stage("ask").getAttribute("data-stage-state")).toBe("active");
    expect(stage("medicines").getAttribute("data-stage-state")).toBe("locked");
    expect(r.container.querySelector("[data-coach-stage='results']")).toBeNull(); // belongs to decision 2
    expect(screen.queryByRole("tab", { name: "Observations" })).toBeNull();
    // An unhelpful question gets an immediate response and does not move you on
    fireEvent.click(screen.getByRole("button", { name: "Does high blood pressure run in your family?" }));
    expect(within(stage("ask")).getByText("Not helpful here")).toBeVisible();
    expect(within(stage("ask")).getByText(/does not explain why her blood pressure is high on three medicines/)).toBeVisible();
    expect(stage("medicines").getAttribute("data-stage-state")).toBe("locked");
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeDisabled();
    // A second unhelpful pick offers a hint
    expect(screen.queryByRole("button", { name: /Show me the key question/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How long have you had high blood pressure?" }));
    expect(screen.getByRole("button", { name: /Show me the key question/ })).toBeVisible();
    // The key question answers, explains and opens the next stage
    fireEvent.click(screen.getByRole("button", { name: "How often do you manage to take each tablet?" }));
    expect(within(stage("ask")).getByText("Key question")).toBeVisible();
    expect(within(stage("ask")).getByText(/Skips amlodipine because of ankle swelling/)).toBeVisible();
    expect(within(stage("ask")).getByText(/Stage complete, with 2 unhelpful picks\./)).toBeVisible();
    expect(stage("medicines").getAttribute("data-stage-state")).toBe("active");
    fireEvent.click(screen.getByRole("button", { name: "Do you take anything you buy yourself, such as painkillers?" }));
    fireEvent.click(screen.getByRole("button", { name: "Look at her home BP diary and how she measures" }));
    expect(within(stage("readings")).getByText(/Now answer the question below\./)).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: /^Not yet resistant hypertension/ }));
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect((r.container.querySelector("[data-assessment-verdict]") as HTMLElement).getAttribute("data-assessment-verdict")).toBe("correct-complete");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    // Decision 2 has its own stage before the question
    expect(stage("results").getAttribute("data-stage-state")).toBe("active");
    fireEvent.click(screen.getByRole("button", { name: "Check kidney function, potassium and sodium" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(within(debrief).getByText("Coached mode (with feedback at each step)")).toBeVisible();
    expect(debrief.querySelector("[data-coach-summary]")!.textContent).toBe("You found 4 of 4 key questions in 6 picks, 2 of them unhelpful.");
  });
  it("assessment removes the checklist and the suggestions, and never locks the answer", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("radio", { name: /^Assessment/ }));
    expect(r.container.querySelector("[data-coached]")).toBeNull();
    expect(screen.getByRole("tab", { name: "Observations" })).toBeVisible();
    expect(within(r.container.querySelector("[data-assessment-banner]") as HTMLElement).getByText("Assessment: no prompts")).toBeVisible();
    expect(screen.queryByText(/Before committing, request:/)).toBeNull();
    expect(screen.getByText("Choose an answer to commit your decision.")).toBeVisible();
    expect(screen.queryByLabelText("Reflection")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: /^Not yet resistant hypertension/ }));
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeEnabled();
    expect(screen.getByLabelText("Reflection")).toBeVisible();
  });
  it("assessment: the right answer with a skipped essential finding is 'Decision correct · assessment incomplete', and the debrief names it", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("radio", { name: /^Assessment/ }));
    // Decision 1: open adherence and home BP, but not the OTC analgesic question
    fireEvent.click(screen.getByRole("button", { name: "Explore missed doses without judgement" }));
    fireEvent.click(screen.getByRole("tab", { name: "Observations" }));
    fireEvent.click(screen.getByRole("button", { name: "Inspect variable home BP and device technique" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Not yet resistant hypertension/ }));
    fireEvent.change(screen.getByLabelText("Reflection"), { target: { value: "The missed doses; unsure about her home readings." } });
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    const verdict = r.container.querySelector("[data-assessment-verdict]") as HTMLElement;
    expect(verdict.getAttribute("data-assessment-verdict")).toBe("correct-incomplete");
    expect(within(verdict).getByText("Decision correct · assessment incomplete")).toBeVisible();
    expect(verdict.textContent).toMatch(/Not opened: Ask explicitly about OTC analgesics\./);
    expect(verdict.textContent).toMatch(/Regular ibuprofen raises blood pressure/);
    expect(screen.getByRole("heading", { name: "Good choice" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    // Decision 2: open everything essential, choose the best action
    expect(screen.getByRole("heading", { name: "What do you do next?" })).toBeVisible();
    expect(screen.getByText("Assessment mode")).toBeVisible();
    fireEvent.click(screen.getByText(/Look back at the consultation/));
    fireEvent.click(screen.getByRole("tab", { name: "Medicines" }));
    fireEvent.click(screen.getByRole("button", { name: "Ask explicitly about OTC analgesics" }));
    fireEvent.click(screen.getByRole("tab", { name: "Results" }));
    fireEvent.click(screen.getByRole("button", { name: "Check creatinine, eGFR, potassium and sodium" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Stop the ibuprofen/ }));
    fireEvent.click(screen.getByRole("button", { name: "Commit decision" }));
    expect((r.container.querySelector("[data-assessment-verdict]") as HTMLElement).getAttribute("data-assessment-verdict")).toBe("correct-complete");
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(debrief.getAttribute("data-assessment-debrief")).toBe("incomplete");
    expect(within(debrief).getByText("Decisions correct · assessment incomplete")).toBeVisible();
    expect(within(debrief).getByText("Assessment mode")).toBeVisible();
    for (const name of ["1. What you checked", "2. What you decided", "3. How you would explain it"]) expect(within(debrief).getByRole("heading", { name })).toBeVisible();
    expect(debrief.querySelectorAll("[data-essential='missed']")).toHaveLength(1);
    expect(debrief.querySelector("[data-essential='missed']")!.textContent).toMatch(/Not opened: Ask explicitly about OTC analgesics/);
    expect(within(debrief).getByText(/The missed doses; unsure about her home readings\./)).toBeVisible();
    expect(within(debrief).getByText(/Why is my blood pressure still high\?/)).toBeVisible();
    expect(within(debrief).getByLabelText("Your explanation to the patient")).toBeVisible();
  });
});
