import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { ASSESSMENT_PILOT_RELEASE, assessmentPassed, assessmentPilotFor, assessmentPilots, outcomeLabel, pilotCase, reviewDecision } from "@/lib/assessment-pilot";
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
  it("the two modes look different: guided shows a checklist that opens findings; assessment shows a no-prompts banner", async () => {
    const r = await start();
    expect(screen.getByRole("radio", { name: /^Guided/ })).toHaveAttribute("aria-checked", "true");
    const guide = r.container.querySelector("[data-guide-panel]") as HTMLElement;
    expect(within(guide).getByText("Guided: open these before you decide")).toBeVisible();
    expect(guide.querySelectorAll("[data-guide-item='todo']")).toHaveLength(3);
    expect(within(guide).getByText(/3 still to open/)).toBeVisible();
    expect(r.container.querySelectorAll("[data-suggested]")).toHaveLength(1); // one essential request is on the Ask tab
    expect(r.container.querySelector("[data-assessment-banner]")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Working notes" })).toBeNull();
    // Guided: the checklist opens the finding for you, and the answer stays locked until all are open
    fireEvent.click(within(guide).getAllByRole("button", { name: "Open" })[1]!);
    expect(guide.querySelectorAll("[data-guide-item='opened']")).toHaveLength(1);
    expect(screen.getByRole("tab", { name: "Medicines" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("radio", { name: /^Not yet resistant hypertension/ }));
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeDisabled();
    expect(screen.getByText("Open the guided items first.")).toBeVisible();
    for (const b of within(guide).getAllByRole("button", { name: "Open" })) fireEvent.click(b);
    expect(within(guide).getByText("All opened. Now answer the question.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Commit decision" })).toBeEnabled();
  });
  it("assessment removes the checklist and the suggestions, and never locks the answer", async () => {
    const r = await start();
    fireEvent.click(screen.getByRole("radio", { name: /^Assessment/ }));
    expect(r.container.querySelector("[data-guide-panel]")).toBeNull();
    expect(r.container.querySelector("[data-suggested]")).toBeNull();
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
