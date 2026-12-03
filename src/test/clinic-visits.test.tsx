import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { hypertensionCases } from "@/lib/data";
import { clinicVisits } from "@/lib/clinic-visits";
import { assessmentPilotFor, bmi, pilotCase, reviewDialogue, rubricScores, consultationSummary } from "@/lib/assessment-pilot";
import { scenarioFor } from "@/lib/prescribing";
import { clipUrl, getClip } from "@/lib/voice";
import { fib4, fib4Band } from "@/components/Fib4Calculator";
import { CLINIC_READING, clinicReadingItem, reviewVisits, takeAways } from "@/lib/assessment-pilot";
import { topicCases } from "@/lib/case-list";
const hypertensionCasesAll = topicCases.hypertension;
import { CaseRunner } from "@/components/CaseRunner";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a> }));
beforeEach(() => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role: "supervisor" }); localStorage.clear(); vi.stubGlobal("Audio", class { volume = 1; play() { return Promise.resolve(); } pause() { /* no-op */ } }); });
const words = (t: string) => t.trim().split(/\s+/).length;
const ids = Object.keys(clinicVisits);

describe("Clinic visits rolled out beyond case 4 (draft): content", () => {
  it("covers every hypertension case except case 4, which has its own file, and is released to learners", () => {
    expect(["complex", ...ids].sort()).toEqual(hypertensionCasesAll.map((c) => c.id).sort());
    expect(ids).toEqual(["foundation", "intermediate", "advanced", "first-prescription", "young-adult", "step-two", "ace-renal", "severe-bp", "pregnancy-planning", "frailty", "resistant-ckd", "amlodipine-oedema", "albuminuric-ckd", "supply-shortage", "pregnancy-26", "carehome-dysphagia", "context-black-48", "context-south-asian-48", "context-black-diabetes", "context-age-58", "context-albuminuria", "context-diabetes-liver"]);
    for (const id of ids) for (const educator of [false, true]) expect(assessmentPilotFor(id, educator)?.decisions.map((d) => d.id), id).toEqual(clinicVisits[id]!.pilot.decisions.map((d) => d.id));
  });
  it.each(ids)("%s: four stages, one key question each, not listed first, with distractors and a reply or result for everything", (id) => {
    const v = clinicVisits[id]!, c = hypertensionCases.find((x) => x.id === id)!;
    expect(v.stages).toHaveLength(4);
    const bank = v.stages.flatMap((s) => s.bank);
    expect(new Set(bank.map((i) => i.id)).size).toBe(bank.length);
    for (const st of v.stages) {
      expect(st.decisionId).toBe(v.pilot.decisions[0]!.id);
      expect(st.bank.filter((i) => i.kind === "key"), st.id).toHaveLength(1);
      expect(st.bank.filter((i) => i.kind === "distractor").length, st.id).toBeGreaterThanOrEqual(2);
      expect(st.bank[0]!.kind, st.id).not.toBe("key");
      for (const i of st.bank) {
        expect(i.say || i.result, i.id).toBeTruthy();
        expect(i.response.length, i.id).toBeGreaterThan(10);
        if (i.say) expect(words(i.say), i.id).toBeLessThanOrEqual(32);
        if (i.actionId) expect(c.actions.some((a) => a.id === i.actionId), i.id).toBe(true);
        if (i.after) expect(st.bank.some((x) => x.id === i.after), i.id).toBe(true);
        // A plain result never carries the coach's interpretation
        if (i.result) expect(i.result, i.id).not.toMatch(/key (question|check)|useful|not helpful|points to|rules out|you should/i);
      }
    }
  });
  it.each(ids)("%s: one assessment with one best answer; the findings it rests on are all key questions", (id) => {
    const v = clinicVisits[id]!, d = v.pilot.decisions[0]!;
    expect(v.pilot.decisions).toHaveLength(1);
    expect(d.prompt).toBe("What is your assessment?");
    expect(d.options).toHaveLength(4);
    expect(d.options.filter((o) => o.quality === "best")).toHaveLength(1);
    for (const o of d.options) { expect(words(o.text), o.id).toBeLessThanOrEqual(10); expect(words(o.feedback), o.id).toBeLessThanOrEqual(50); expect(o.source).toMatch(/NICE (NG(136|148|133|203|28)|PH38)|Specialist Pharmacy Service/); }
    const keys = v.stages.flatMap((s) => s.bank).filter((i) => i.kind === "key").map((i) => i.actionId);
    const essential = v.pilot.essential[d.id]!;
    expect(essential.length).toBeGreaterThanOrEqual(3);
    for (const e of essential) { expect(keys, e.id).toContain(e.id); expect(e.why.length).toBeGreaterThan(30); }
    expect([...d.requires].sort()).toEqual(essential.map((e) => e.id).sort());
    expect(v.pilot.correctLine).toMatch(/^You correctly/);
  });
  it.each(ids)("%s: everything the prescription marking needs can be found in the consultation", (id) => {
    const reachable = clinicVisits[id]!.stages.flatMap((s) => s.bank).map((i) => i.actionId).filter(Boolean);
    for (const need of scenarioFor(id)!.required) expect(reachable, `${id}: ${need}`).toContain(need);
  });
  it.each(ids)("%s: closing choices mix right, weak and unsafe; cues and scoring point at real questions", (id) => {
    const v = clinicVisits[id]!, bank = v.stages.flatMap((s) => s.bank).map((i) => i.id);
    for (const list of [v.plan, v.safetyNet]) { expect(new Set(list.map((o) => o.quality))).toEqual(new Set(["right", "weak", "unsafe"])); expect(list[0]!.quality).not.toBe("right"); for (const o of list) expect(o.why.length).toBeGreaterThan(20); }
    expect(v.plan).toHaveLength(8); expect(v.safetyNet).toHaveLength(5);
    expect(v.plan.filter((o) => o.monitoring)).toHaveLength(2);
    expect(v.plan.filter((o) => o.monitoring).every((o) => o.quality === "right")).toBe(true);
    for (const cue of v.cues) { expect(bank).toContain(cue.raisedBy); expect(bank).toContain(cue.followUp); expect(cue.missed).toMatch(/^The patient (said|asked)/); }
    for (const x of [...v.rubric.concerns.full, ...v.rubric.concerns.partial, ...v.rubric.serious.full, ...v.rubric.serious.partial, ...v.rubric.history]) expect(bank, x).toContain(x);
    expect(v.rubric.history).toHaveLength(3);
  });
  it.each(ids)("%s: the record is fictional and consistent with the case", (id) => {
    const v = clinicVisits[id]!, c = pilotCase(hypertensionCases.find((x) => x.id === id)!, v.pilot);
    expect(v.record.letters.length).toBeGreaterThan(0);
    expect(v.learnMore.length).toBeGreaterThanOrEqual(2);
    for (const l of v.record.letters) { expect(`${l.address.join(" ")} ${l.to}`).toMatch(/fictional.*fictional/); expect(l.recommendations.length).toBeGreaterThan(0); }
    const clinic = c.initialFacts.find((f) => /BP/.test(f.label))!.value;
    // In case 8 he is dehydrated today, so today’s reading is lower than the one that prompted the visit
    if (id !== "ace-renal") expect(clinic).toContain(`${v.observations.bp.systolic}/${v.observations.bp.diastolic}`);
    expect(v.observations.bp.recorded).toContain(`${v.observations.bp.systolic}/${v.observations.bp.diastolic}`);
    expect(v.observations.bp.positions.filter((x) => x.right)).toHaveLength(1);
    expect(v.observations.bp.cuffs.filter((x) => x.right)).toHaveLength(1);
    expect(bmi(v.observations.body)).toBeGreaterThan(17);
    expect(v.observations.bp.arm).toMatch(c.patient.sex === "Male" ? /^His/ : /^Her/);
  });
  it.each(ids)("%s: asking only the key questions and choosing well scores the decision right and leaves the cue to practise", (id) => {
    const v = clinicVisits[id]!, d = v.pilot.decisions[0]!;
    const keys = v.stages.flatMap((s) => s.bank).filter((i) => i.kind === "key");
    const essentialKey = keys.find((k) => v.pilot.essential[d.id]!.some((e) => e.id === k.actionId))!;
    const record = { decisionId: d.id, optionId: d.options.find((o) => o.quality === "best")!.id, sought: [], at: "2026-12-02T10:00:00.000Z", mode: "guided" as const, dialogue: true, asked: keys.map((k) => k.id), reasoning: [{ itemId: essentialKey.id, bearing: "supports" as const }], planPicks: v.plan.filter((o) => o.quality === "right").map((o) => o.id), netPicks: v.safetyNet.filter((o) => o.quality === "right").map((o) => o.id) };
    const review = reviewDialogue(id, v.pilot, record);
    expect(review).toMatchObject({ classificationCorrect: true, reasoning: "shown" });
    expect(review.keysMissed).toEqual([]);
    const summary = consultationSummary(id, review, record.asked);
    expect(summary.complete).toBe(false);
    expect(summary.gaps).toEqual(v.cues.map((q) => q.missed));
    const rubric = rubricScores(id, v.pilot, record)!;
    expect(Object.fromEntries(rubric.rows.map((r) => [r.id, r.score]))).toMatchObject({ documentation: 2, monitoring: 2, management: 2, "safety-netting": 2 });
  });
});

describe("Clinic visits rolled out beyond case 4 (draft): each case opens and runs to the debrief", () => {
  it.each(ids)("%s", async (id) => {
    const c = hypertensionCases.find((x) => x.id === id)!, v = clinicVisits[id]!;
    const r = render(<AppProvider><CaseRunner c={c} /></AppProvider>);
    await screen.findByRole("heading", { name: c.title });
    expect(r.container.querySelector("[data-appointment]")!.textContent).toContain(v.record.appointment.reason);
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    expect(screen.getByText(`“${c.opening}”`)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    for (const [n, st] of v.stages.entries()) {
      const key = st.bank.find((i) => i.kind === "key")!;
      fireEvent.click(screen.getByRole("button", { name: key.label }));
      if (key.say) expect(r.container.querySelector(`[data-patient-reply='${key.id}']`)!.textContent).toContain(key.say);
      if (key.result) expect(r.container.querySelector(`[data-neutral-result='${key.id}']`)!.textContent).toContain(key.result);
      // A follow-up appears once the patient has raised it
      for (const f of st.bank.filter((i) => i.after === key.id)) expect(screen.getByRole("button", { name: f.label })).toBeVisible();
      fireEvent.click(screen.getByRole("button", { name: n < v.stages.length - 1 ? /^Next:/ : /Go to the decision/ }));
    }
    const d = v.pilot.decisions[0]!;
    fireEvent.click(screen.getByRole("radio", { name: d.options.find((o) => o.quality === "best")!.text }));
    fireEvent.change(screen.getByRole("combobox", { name: "Finding that shaped your decision" }), { target: { value: v.stages[0]!.bank.find((i) => i.kind === "key")!.id } });
    const planGroup = screen.getByRole("group", { name: "What would you do next?" });
    for (const o of v.plan.filter((x) => x.quality === "right")) fireEvent.click(within(planGroup).getByRole("checkbox", { name: o.text }));
    const netGroup = screen.getByRole("group", { name: "What do you tell the patient to look out for?" });
    for (const o of v.safetyNet.filter((x) => x.quality === "right")) fireEvent.click(within(netGroup).getByRole("checkbox", { name: o.text }));
    // Where the patient comes back for results, the prescription question waits for that visit
    if (!v.review) { expect(screen.getByRole("button", { name: "Submit decision" })).toBeDisabled(); fireEvent.click(screen.getByRole("radio", { name: "Yes: start or change a medicine" })); }
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    const debrief = screen.getByRole("region", { name: "Assessment debrief" });
    expect(debrief.querySelector("[data-card='decision']")!.textContent).toBe(`Assessment correct${v.pilot.correctLine}`);
    expect(debrief.querySelector("[data-card='consultation']")!.textContent).toBe(`Consultation incomplete${v.cues[0]!.missed}`);
    expect(debrief.querySelector("[data-rubric-row='management']")!.getAttribute("data-rubric-score")).toBe("2");
    expect(debrief.querySelector("[data-rubric-row='monitoring']")!.getAttribute("data-rubric-score")).toBe("2");
    // The prescription has its own page after the debrief
    if (v.review) {
      fireEvent.click(screen.getByRole("button", { name: /the results visit/ }));
      const visit = screen.getByRole("region", { name: "Results visit" });
      expect(visit.getAttribute("data-review-state")).toBe("gathering");
      fireEvent.click(within(visit).getByRole("button", { name: v.review.stage.bank.find((i) => i.kind === "key")!.label }));
      fireEvent.click(within(visit).getByRole("radio", { name: v.review.decision.options.find((o) => o.quality === "best")!.text }));
      expect(within(visit).getByRole("button", { name: "Submit decision" })).toBeDisabled();
      fireEvent.click(within(visit).getByRole("radio", { name: "Yes: start or change a medicine" }));
      fireEvent.click(within(visit).getByRole("button", { name: "Submit decision" }));
      expect(visit.querySelector("[data-card='review-decision']")!.getAttribute("data-quality")).toBe("best");
    }
    fireEvent.click(screen.getByRole("button", { name: /Continue to the prescription/ }));
    expect(screen.getByRole("region", { name: "Simulated prescription pad" })).toBeVisible();
  }, 30000);
  it("offers today's clinic reading as a finding; it earns reasoning credit in cases 1 and 8 only", () => {
    const credit = (id: string) => reviewDialogue(id, clinicVisits[id]!.pilot, { decisionId: `${id}-assessment`, optionId: "a", asked: [], reasoning: [{ itemId: CLINIC_READING, bearing: "supports" }] } as never).reasoning;
    expect(clinicReadingItem("foundation")!.label).toBe("Today’s clinic reading: 154/96 mmHg");
    expect(credit("foundation")).toBe("shown");
    expect(credit("severe-bp")).toBe("shown");
    expect(credit("intermediate")).toBe("not-shown");
  });
  it("every case: a take-away of the guideline steps used, and questions about the learner's own practice", () => {
    // Every hypertension case ends with a take-away
    expect(Object.keys(takeAways).sort()).toEqual(hypertensionCasesAll.map((c) => c.id).sort());
    for (const [id, t] of Object.entries(takeAways)) {
      expect(t.title, id).toMatch(/: what to (do|check first)$/);
      expect(t.points, id).toHaveLength(4);
      for (const x of t.points) expect(x.split(/\s+/).length, `${id}: ${x}`).toBeLessThanOrEqual(24);
      expect(t.source.url, id).toMatch(/^https:\/\//);
      expect(t.practice, id).toHaveLength(3);
      expect(new Set(t.practice.map((q) => q.id)).size, id).toBe(3);
      expect(t.practice.filter((q) => /^Who do you ask/.test(q.ask)), id).toHaveLength(1);
      for (const q of t.practice) expect(q.ask, id).toMatch(/\?$/);
    }
    const t = takeAways["foundation"]!;
    expect(t.source.url).toMatch(/nice\.org\.uk\/guidance\/ng136/);
    expect(t.practice.some((q) => /Who do you ask/.test(q.ask))).toBe(true);
    // The clinic measurement steps can be done in the visit, not only read afterwards
    const readings = clinicVisits["foundation"]!.stages.find((st) => st.id === "readings")!.bank;
    expect(readings.map((i) => i.id)).toEqual(expect.arrayContaining(["f:arms", "f:second", "f:confirm"]));
  });
  it("every visit opens with the reason for the visit, and the concerns line needs it plus the follow-up", () => {
    for (const [id, v] of Object.entries(clinicVisits)) {
      const first = v.stages[0]!.bank[0]!;
      expect(first.label, id).toBe("What were you hoping we could do today?");
      expect(first.say!.split(/\s+/).length, id).toBeLessThanOrEqual(32);
      expect(v.rubric.reason, id).toBe(first.id);
      const row = (asked: string[]) => rubricScores(id, v.pilot, { decisionId: `${id}-assessment`, optionId: "a", asked } as never)!.rows[0]!.score;
      expect(row([]), id).toBe(0);
      expect(row([first.id]), id).toBe(1);
      expect(row([first.id, v.cues[0]!.followUp]), id).toBe(2);
    }
  });
  it("coach answers carry a source; case 12 cites the trial evidence for lercanidipine", () => {
    const alt = clinicVisits["amlodipine-oedema"]!.stages.flatMap((st) => st.bank).find((i) => i.id === "o:alternatives")!;
    const altUrls = ([] as { url: string }[]).concat(alt.ref as never).map((x) => x.url);
    expect(altUrls).toEqual(["https://www.nice.org.uk/guidance/ng136", "https://doi.org/10.1016/j.clinthera.2009.08.010"]);
    expect(alt.response).toMatch(/thiazide-like diuretic/);
    expect(clinicVisits["amlodipine-oedema"]!.learnMore.map((l) => l.url)).toContain(altUrls[1]);
  });
  it("every case: every reply the patient says aloud has a clip made from the exact on-screen text", () => {
    for (const id of ids) {
      const spoken = clinicVisits[id]!.stages.flatMap((st) => st.bank).filter((i) => i.say);
      expect(spoken.length, id).toBeGreaterThanOrEqual(8);
      for (const i of spoken) { const clip = getClip(`coach:${id}:${i.id}`); expect(clip?.matches, `${id} ${i.id}`).toBe(i.say); expect(clipUrl(clip!), `${id} ${i.id}`).toBeTruthy(); }
    }
  });
  it.each([["carehome-dysphagia", true], ["first-prescription", false]] as const)("%s: saying no prescription skips the pad, and the finish page says whether that was right", async (id, right) => {
    const c = hypertensionCases.find((x) => x.id === id)!, v = clinicVisits[id]!;
    const r = render(<AppProvider><CaseRunner c={c} /></AppProvider>);
    await screen.findByRole("heading", { name: c.title });
    fireEvent.click(screen.getByRole("button", { name: "Call the patient in" }));
    fireEvent.click(screen.getByRole("button", { name: /Start the consultation/ }));
    for (const [n, st] of v.stages.entries()) { fireEvent.click(screen.getByRole("button", { name: st.bank.find((i) => i.kind === "key")!.label })); fireEvent.click(screen.getByRole("button", { name: n < v.stages.length - 1 ? /^Next:/ : /Go to the decision/ })); }
    fireEvent.click(screen.getByRole("radio", { name: v.pilot.decisions[0]!.options.find((o) => o.quality === "best")!.text }));
    fireEvent.click(screen.getByRole("radio", { name: "No prescription today" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit decision" }));
    // No prescription step in the progress chips, and the debrief leads straight to the finish
    expect(within(r.container.querySelector("[data-case-steps]") as HTMLElement).queryByText(/Prescription/)).toBeNull();
    expect(screen.queryByRole("button", { name: /Continue to the prescription/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Finish the case/ }));
    const row = r.container.querySelector("[data-finish-row='prescription']") as HTMLElement;
    expect(row.getAttribute("data-ok")).toBe(right ? "yes" : "no");
    expect(row.textContent).toMatch(right ? /No prescription today: the right call/ : /This patient needed a prescription today/);
    if (right) expect(screen.queryByRole("button", { name: "Write the prescription" })).toBeNull();
    else { fireEvent.click(screen.getByRole("button", { name: "Write the prescription" })); expect(screen.getByRole("region", { name: "Simulated prescription pad" })).toBeVisible(); }
  });
  it("case 1 has a results visit: stage 1 with a 12% risk, a shared decision, and a prescription to follow", () => {
    expect(Object.keys(reviewVisits)).toEqual(["foundation", "intermediate", "advanced", "young-adult", "step-two", "ace-renal", "severe-bp", "frailty", "resistant-ckd", "context-diabetes-liver"]);
    const r = reviewVisits["foundation"]!;
    expect(r.when).toBe("Two weeks later");
    expect(r.record.letters[0]!.results.join(" ")).toMatch(/146\/92/);
    expect(r.record.results.map((x) => x.text).join(" ")).toMatch(/QRISK3 12%/);
    expect(r.stage.bank.filter((i) => i.kind === "key")).toHaveLength(1);
    expect(r.stage.bank.some((i) => /family origin/.test(i.label))).toBe(true);
    for (const i of r.stage.bank) { expect(Boolean(i.say) || Boolean(i.result), i.id).toBe(true); if (i.say) expect(i.say.split(/\s+/).length).toBeLessThanOrEqual(32); }
    expect(r.decision.options.filter((o) => o.quality === "best").map((o) => o.text)).toEqual(["Stage 1 with a 10-year risk of 12%: discuss a medicine plus lifestyle"]);
    expect(r.decision.options[0]!.quality).not.toBe("best");
    for (const o of r.decision.options) expect(o.source).toMatch(/NICE NG136/);
    expect(r.needsPrescription).toBe(true);
    // Step 1 under 55 is an ACE inhibitor or ARB, and the pad accepts either
    expect(scenarioFor("foundation")!.safeDrugs).toEqual(expect.arrayContaining(["ramipril", "lisinopril", "losartan", "candesartan"]));
  });
  it("case 1's results arrive as separate reports with reference ranges, as a laboratory would send them", () => {
    const reports = reviewVisits["foundation"]!.record.reports!;
    expect(reports.map((r) => r.title)).toEqual(["Renal profile", "Full blood count", "Liver profile", "Lipid profile (non-fasting)", "HbA1c", "Urine albumin:creatinine ratio", "12-lead ECG", "Cardiovascular risk (QRISK3)"]);
    for (const r of reports) {
      expect(r.from, r.id).toMatch(/fictional/);
      expect(Boolean(r.tests?.length) || Boolean(r.text?.length), r.id).toBe(true);
      for (const t of r.tests ?? []) { expect(t.value.length, t.name).toBeGreaterThan(0); expect(t.range, t.name).toBeTruthy(); }
    }
    // Only the cholesterol results are outside range, and the report says so without interpreting them
    expect(reports.flatMap((r) => (r.tests ?? []).filter((t) => t.flag).map((t) => `${t.name} ${t.flag}`))).toEqual(["Total cholesterol H", "Non-HDL cholesterol H"]);
    expect(reports.find((r) => r.id === "renal")!.tests!.map((t) => t.name)).toEqual(["Sodium", "Potassium", "Urea", "Creatinine", "eGFR"]);
  });
  it.each(Object.keys(reviewVisits))("%s: the results visit is complete and consistent", (id) => {
    const r = reviewVisits[id]!;
    expect(r.when).toMatch(/later$/);
    expect(r.opening.split(/\s+/).length).toBeLessThanOrEqual(32);
    expect(r.stage.bank.filter((i) => i.kind === "key")).toHaveLength(1);
    expect(r.stage.bank[0]!.kind).not.toBe("key");
    expect(r.stage.bank.filter((i) => i.kind === "distractor").length).toBeGreaterThanOrEqual(2);
    for (const i of r.stage.bank) { expect(Boolean(i.say) || Boolean(i.result), i.id).toBe(true); if (i.say) expect(i.say.split(/\s+/).length, i.id).toBeLessThanOrEqual(32); if (i.after) expect(r.stage.bank.some((x) => x.id === i.after && x.kind === "key"), i.id).toBe(true); }
    expect(r.decision.options).toHaveLength(4);
    expect(r.decision.options.filter((o) => o.quality === "best")).toHaveLength(1);
    expect(r.decision.options[0]!.quality).not.toBe("best");
    expect(r.decision.options.some((o) => o.quality === "unsafe")).toBe(true);
    for (const o of r.decision.options) { expect(o.text.split(/\s+/).length, o.text).toBeLessThanOrEqual(14); expect(o.feedback.split(/\s+/).length, o.text).toBeLessThanOrEqual(50); expect(o.source).toMatch(/NICE (NG(136|28|49|148|203|249|5)|PH38)|BSG/); }
    // Full reports, each with ranges; a flag only ever sits on a test that has a range
    expect(r.record.reports!.length).toBeGreaterThanOrEqual(6);
    for (const rep of r.record.reports!) for (const t of rep.tests ?? []) expect(t.range, `${rep.id} ${t.name}`).toBeTruthy();
    // Whether a prescription is right at this visit matches what the pad accepts
    const drugs = scenarioFor(id)!.safeDrugs.filter((d) => d !== "none");
    expect(drugs.length > 0).toBe(r.needsPrescription);
    // The patient speaks the opening and every reply, from the exact on-screen text
    expect(getClip(`review:${id}`)?.matches, `review:${id}`).toBe(r.opening);
    for (const i of r.stage.bank.filter((x) => x.say)) expect(getClip(`coach:${id}:${i.id}`)?.matches, i.id).toBe(i.say);
  });
  it("case 23: two new diagnoses, then a raised ALT three months later worked up with FIB-4", () => {
    const v = clinicVisits["context-diabetes-liver"]!;
    expect(v.pilot.decisions[0]!.options.find((o) => o.quality === "best")!.text).toBe("Stage 2 hypertension; HbA1c needs repeating to confirm diabetes");
    // The diabetes nurse starts the diabetes treatment; the learner chooses the blood pressure tablet
    const r = v.review!;
    expect(r.record.letters[0]!.from).toMatch(/Diabetes Specialist Nurse/);
    expect(r.record.medicines.map((m) => m.name)).toEqual(expect.arrayContaining([expect.stringMatching(/^Metformin/)]));
    expect(r.decision.options.find((o) => o.quality === "best")!.text).toMatch(/ARB such as losartan/);
    expect(scenarioFor("context-diabetes-liver")!.safeDrugs).toEqual(["losartan"]);
    // Three months later: raised ALT, an indeterminate FIB-4, and the resources to manage it
    const l = v.later!;
    expect(l.askRx).toBe(false); expect(l.tool).toBe("fib4");
    expect(fib4(46, 58, 84, 182)!.toFixed(2)).toBe("1.60");
    expect(fib4Band(1.6, 46).band).toBe("indeterminate"); expect(fib4Band(1.2, 46).band).toBe("low"); expect(fib4Band(1.8, 70).band).toBe("low"); expect(fib4Band(3.4, 46).band).toBe("high"); expect(fib4Band(1, 30).band).toBe("not-valid");
    const liver = l.record.reports!.find((x) => x.id === "liver")!;
    expect(liver.tests!.filter((t) => t.flag).map((t) => t.name)).toEqual(["ALT", "AST", "Gamma GT"]);
    expect(l.record.reports!.find((x) => x.id === "fbc")!.tests!.find((t) => t.name === "Platelets")!.value).toBe("182");
    expect(l.decision.options.find((o) => o.quality === "best")!.text).toMatch(/ELF/);
    for (const rs of [r.resources!, l.resources!]) for (const x of rs) expect(x.when.length, x.title).toBeGreaterThan(30);
    expect(l.resources!.map((x) => x.source)).toEqual(expect.arrayContaining(["NICE", "British Society of Gastroenterology"]));
  });
  it("consultation-skill answers cite consultation sources, not the condition guideline", () => {
    const urls = (ref: unknown) => ([] as { url: string }[]).concat(ref as never).map((x) => x.url);
    for (const [id, v] of Object.entries(clinicVisits)) {
      const opening = v.stages[0]!.bank[0]!;
      expect(urls(opening.ref), id).toEqual(["https://www.nice.org.uk/guidance/ng197", "https://www.nice.org.uk/guidance/cg138", "https://doi.org/10.1097/00001888-200308000-00011"]);
      for (const item of [...v.stages.flatMap((s) => s.bank), ...(v.review?.stage.bank ?? []), ...(v.later?.stage.bank ?? [])].filter((i) => /worr|bother|matters most|like to happen|like to understand|like to know|been told|feel about/i.test(i.label) && i.kind !== "distractor"))
        expect(urls(item.ref).some((u) => /cg138|ng197|cg76|00001888-200308000|berh\.2009/.test(u)), `${id} ${item.id}`).toBe(true);
    }
    const worry = clinicVisits["foundation"]!.stages[0]!.bank.find((i) => i.id === "f:worry")!;
    expect(urls(worry.ref)).toEqual(["https://www.nice.org.uk/guidance/cg138", "https://doi.org/10.1016/j.berh.2009.12.013"]);
  });
});
