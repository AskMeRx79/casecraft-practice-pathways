import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params }: { children: React.ReactNode; to: string; params?: Record<string, string> }) => (
    <a href={params ? Object.entries(params).reduce((p, [k, v]) => p.replace(`$${k}`, v), to) : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { topics, topicVisible, visibleTopics, visibleItems, getTopic, DRAFT_BADGE, PENDING_REVIEW, itemReleased, itemIsDraft } from "@/lib/topics";
import { lipidCases } from "@/lib/lipid-cases";
import { lipidRxSpecs, lipidSafetyChecks, lipidInteractions, markLipidPrescription, strengthMg } from "@/lib/lipid-prescribing";
import { markPrescription, emptyPrescription, type PrescriptionDraft } from "@/lib/prescribing";
import { getFormulary } from "@/lib/formulary";
import { lipidQuestionBank } from "@/lib/lipid-questions";
import { lipidResources } from "@/lib/lipid-resources";
import { academyResources } from "@/lib/academy-resources";
import { gems } from "@/lib/gems";
import { lunchtimeBank } from "@/lib/lunchtime";
import { hypertensionCases } from "@/lib/data";
import { coreCases, coreCasesFor, comparisonCasesFor, caseCountLabel, caseUnlocked, safelyCompletedIds, unlockHint, topicOf, nextCaseId, caseStatus, type CaseStatus } from "@/lib/case-list";
import { inclusivePatientImages, lipidPatientImages } from "@/lib/patient-portraits";
import { sectionFor } from "@/lib/sections";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { Academy } from "@/components/Academy";
import { TopicGate } from "@/components/Topics";
import { LunchtimeQuiz } from "@/components/LunchtimeQuiz";
import { Route as LibraryRoute } from "@/routes/library";

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const LibraryPage = (LibraryRoute as unknown as { options: { component: () => React.ReactElement } }).options.component;
beforeEach(() => { h.saved = undefined; });

describe("topic registry and draft visibility", () => {
  it("keeps hypertension live and Lipids draft behind one status value", () => {
    expect(getTopic("hypertension").status).toBe("live");
    expect(getTopic("lipids").status).toBe("draft");
    expect(topics.filter((t) => t.status === "draft").map((t) => t.id)).toEqual(["lipids"]);
    expect(topicVisible("lipids", "learner")).toBe(false);
    expect(topicVisible("lipids", "supervisor")).toBe(true);
    expect(topicVisible("lipids", "advisor")).toBe(true);
    expect(visibleTopics("learner").map((t) => t.id)).toEqual(["hypertension"]);
    expect(visibleTopics("supervisor").map((t) => t.id)).toEqual(["hypertension", "lipids"]);
  });

  it("releases the Lipids Gem to learners while the rest of the draft topic stays hidden", () => {
    const lipidGem = gems.find((g) => g.id === "lipids-on-one-screen")!;
    expect(itemReleased(lipidGem)).toBe(true);
    expect(itemIsDraft(lipidGem)).toBe(false);
    expect(visibleItems(gems, "learner").filter((g) => g.topic === "lipids").map((g) => g.id)).toEqual(["lipids-on-one-screen"]);
    expect(topicVisible("lipids", "learner")).toBe(false);
  });

  it("filters every unreleased draft item out of learner lists (questions, resources)", () => {
    expect(visibleItems(gems, "supervisor").some((g) => g.id === "lipids-on-one-screen")).toBe(true);
    expect(visibleItems(lipidQuestionBank, "learner")).toHaveLength(0);
    expect(visibleItems(lipidResources, "learner")).toHaveLength(0);
    // Lipids never enters the hypertension banks that learners see.
    expect(lunchtimeBank.some((q) => q.id.startsWith("lq"))).toBe(false);
    expect(academyResources.some((r) => r.topic === "lipids")).toBe(false);
    expect(hypertensionCases.some((c) => c.id.startsWith("lipids-"))).toBe(false);
  });

  it("shows a fresh learner no Lipids on Cases, Library or Lunchtime", async () => {
    const { container, unmount } = render(<AppProvider><Academy /><LibraryPage /><LunchtimeQuiz /></AppProvider>);
    await screen.findByRole("heading", { name: `Core pathway · ${coreCases.length} cases` });
    await waitFor(() => expect(screen.getAllByRole("radio")[0]).not.toBeDisabled());
    // The released Lipids Gem may appear in the Library; nothing else from the draft topic may.
    const rest = container.cloneNode(true) as HTMLElement;
    rest.querySelectorAll('a[href*="gems/lipids-on-one-screen"]').forEach((a) => (a.closest("li, article, [class*='card'], div") ?? a).remove());
    expect(rest.textContent).not.toMatch(/lipid/i);
    expect(screen.queryByRole("navigation", { name: "Case topics" })).toBeNull();
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
    unmount();
  });

  it("gates Lipids pages for learners and opens them with a draft badge for educators", async () => {
    asRole("learner");
    const learner = render(<AppProvider><TopicGate topic="lipids"><Academy topic="lipids" /></TopicGate></AppProvider>);
    expect(await screen.findByRole("heading", { name: "This topic is not available yet" })).toBeVisible();
    learner.unmount();

    asRole("supervisor");
    render(<AppProvider><TopicGate topic="lipids"><Academy topic="lipids" /></TopicGate></AppProvider>);
    await screen.findByRole("heading", { name: `Core pathway · ${lipidCases.length} cases` });
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(crumbs).getByRole("link", { name: "Cases" })).toHaveAttribute("href", "/practicelab");
    expect(within(crumbs).getByRole("link", { name: "Cardiovascular" })).toHaveAttribute("href", "/practicelab/cardiovascular");
    expect(within(crumbs).getByText("Lipids")).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByText(DRAFT_BADGE).length).toBeGreaterThan(1);
    expect(document.querySelectorAll("[data-case-status]")).toHaveLength(lipidCases.length);
    expect(screen.getAllByRole("link", { name: /Open case/ })).toHaveLength(lipidCases.length); // educator view opens all
  });

  it("shows educators the Lipids Go deeper panel and gem in the Library", async () => {
    asRole("supervisor");
    render(<AppProvider><LibraryPage /></AppProvider>);
    expect(await screen.findByText("Go deeper · Lipids")).toBeVisible();
    expect(screen.getByText("Lipids on one screen")).toBeVisible();
  });
});

describe("lipid case data integrity", () => {
  it("has six fictional cases, each with governance, a portrait and 2–5 decisions", () => {
    expect(lipidCases).toHaveLength(6);
    expect(new Set(lipidCases.map((c) => c.id)).size).toBe(6);
    const htnFaces = new Set(Object.values(inclusivePatientImages));
    for (const c of lipidCases) {
      expect(c.fictional).toBe(true);
      expect(c.topic).toBe("lipids");
      expect(topicOf(c.id)).toBe("lipids");
      expect(c.governance).toMatchObject({ reviewedBy: PENDING_REVIEW, status: "draft" });
      expect(c.governance!.source.length).toBeGreaterThan(5);
      expect(c.governance!.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.governance!.reviewDue > c.governance!.checked).toBe(true);
      expect(lipidPatientImages[c.id]).toBeTruthy();
      expect(htnFaces.has(lipidPatientImages[c.id]!)).toBe(false);
      expect(c.decisions.length).toBeGreaterThanOrEqual(2);
      expect(c.decisions.length).toBeLessThanOrEqual(5);
    }
    expect(new Set(Object.values(lipidPatientImages)).size).toBe(6);
  });

  it("gives every decision 3–4 options with exactly one best, sourced feedback ≤50 words", () => {
    for (const c of lipidCases) for (const d of c.decisions) {
      expect(d.options.length).toBeGreaterThanOrEqual(3);
      expect(d.options.length).toBeLessThanOrEqual(4);
      expect(d.options.filter((o) => o.quality === "best")).toHaveLength(1);
      expect(d.sources?.length).toBeGreaterThan(0);
      for (const s of d.sources!) expect(s.url).toMatch(/^https:\/\//);
      for (const o of d.options) {
        expect(o.source, `${c.id}/${d.id}/${o.id}`).toBeTruthy();
        expect(words(o.feedback), `${c.id}/${d.id}/${o.id}`).toBeLessThanOrEqual(50);
      }
      for (const id of d.requires) expect(c.actions.some((a) => a.id === id), `${c.id}/${d.id} requires ${id}`).toBe(true);
    }
  });

  it("keeps every case step within 60 words", () => {
    for (const c of lipidCases) {
      expect(words(c.opening)).toBeLessThanOrEqual(60);
      for (const a of c.actions) expect(words(a.finding), `${c.id}/${a.id}`).toBeLessThanOrEqual(60);
      for (const d of c.decisions) {
        expect(words(`${d.prompt} ${d.context}`), `${c.id}/${d.id}`).toBeLessThanOrEqual(60);
        for (const o of d.options) expect(words(o.text), `${c.id}/${d.id}/${o.id}`).toBeLessThanOrEqual(60);
      }
    }
  });

  it("cites the named trials by DOI", () => {
    const text = JSON.stringify(lipidCases);
    for (const doi of ["10.1056/NEJMc2031173", "10.1136/bmj.n135", "10.1056/NEJMoa2304146", "10.1056/NEJMoa2215024", "10.1056/NEJMoa1912387", "10.3399/bjgp24X738141"]) expect(text).toContain(doi);
  });

  it("keeps the Gem, quick questions and Go deeper links within the topic rules", () => {
    const gem = gems.find((g) => g.id === "lipids-on-one-screen")!;
    expect(gem.topic).toBe("lipids");
    expect(gem.governance).toMatchObject({ status: "approved" });
    expect(gem.governance?.reviewedBy).toMatch(/^Released by clinical lead/);
    expect(gem.governance?.reviewedBy).not.toBe(PENDING_REVIEW);
    expect(gem.boxes.map((b) => b.title)).toEqual(["Assess", "Primary prevention", "Lifestyle", "Secondary prevention", "Check at 2–3 months", "Next steps", "Red flags", "Drugs & doses"]);
    for (const b of gem.boxes) {
      expect(words([...(b.items ?? []), ...(b.drugs ?? []).map((d) => d.when), b.note ?? ""].join(" ")), b.title).toBeLessThanOrEqual(25);
      expect(b.source).toMatch(/^Based on NICE .*checked \d{1,2} \w+ \d{4}$/);
    }
    expect(lipidQuestionBank).toHaveLength(10);
    for (const q of lipidQuestionBank) {
      expect(q.options[q.correct]).toBeDefined();
      expect(words(q.explanation), q.id).toBeLessThanOrEqual(40);
      expect(q.source.url).toMatch(/^https:\/\//);
      expect(q.governance).toMatchObject({ reviewedBy: PENDING_REVIEW, status: "draft" });
    }
    for (const r of lipidResources) {
      expect(r).toMatchObject({ topic: "lipids", status: "draft", reviewer: PENDING_REVIEW });
      expect(r.url).toMatch(/^https:\/\/(www\.nice\.org\.uk\/guidance\/|bnf\.nice\.org\.uk\/drugs\/|www\.hiv-druginteractions\.org\/|doi\.org\/10\.|www\.england\.nhs\.uk\/aac\/|www\.bhiva\.org\/|www\.eacsociety\.org\/)/);
      expect(r.checked && r.reviewDue && r.verification && r.access).toBeTruthy();
    }
  });
});

const full = (caseId: string, over: Partial<PrescriptionDraft> = {}): PrescriptionDraft => ({
  ...emptyPrescription(), plan: "initiate", indication: "Lipid modification for CVD prevention", drug: "atorvastatin", strength: "20 mg", formulation: "tablets", dose: "20 mg", route: "oral", frequency: "once daily", quantity: "28 tablets",
  target: "Non-HDL reduction above 40%", shared: true, checks: [...lipidSafetyChecks], doseVerified: true, monitorDays: 90, monitoring: "Repeat lipid profile and ALT at 2–3 months", followup: "Practice pharmacist review at 3 months",
  counselling: "Report unexplained muscle pain or weakness; adherence; pregnancy and contraception; interaction checks", documentation: "Risk discussed, shared decision recorded, statin started, monitoring plan agreed and booked",
  referral: lipidRxSpecs.find((s) => s.caseId === caseId)!.referral, clinicalReason: "Guideline indication confirmed after assessment and shared decision", ...over,
});
const sought = (caseId: string) => lipidCases.find((c) => c.id === caseId)!.actions.map((a) => a.id);
const mark = (caseId: string, over: Partial<PrescriptionDraft> = {}) => markPrescription(caseId, full(caseId, over), sought(caseId), getFormulary("demo"));

describe("deterministic lipid prescribing rules", () => {
  it("passes atorvastatin 20 mg once daily for primary prevention (case 2)", () => {
    const r = mark("lipids-starting-statin");
    expect(r.critical).toEqual([]);
    expect(r.drugChoice?.status).toBe("correct");
    expect(r.passed).toBe(true);
  });

  it("flags a wrong drug or dose in case 2", () => {
    const simva = mark("lipids-starting-statin", { drug: "simvastatin", strength: "40 mg", dose: "40 mg" });
    expect(simva.passed).toBe(false);
    expect(simva.drugChoice?.status).toBe("unsafe");
    expect(simva.critical.join(" ")).toMatch(/amlodipine/);
    const eighty = mark("lipids-starting-statin", { strength: "80 mg", dose: "80 mg" });
    expect(eighty.passed).toBe(false);
    expect(eighty.scores["Dose / formulation"]).toBe(0);
    const ezetimibe = mark("lipids-starting-statin", { drug: "ezetimibe", strength: "10 mg", dose: "10 mg" });
    expect(ezetimibe.passed).toBe(false);
    expect(ezetimibe.drugChoice?.status).toBe("incorrect");
  });

  it("passes atorvastatin 80 mg in FH (case 4) and ezetimibe 10 mg in case 6", () => {
    expect(mark("lipids-familial-hypercholesterolaemia", { strength: "80 mg", dose: "80 mg" }).passed).toBe(true);
    expect(mark("lipids-ezetimibe-bempedoic", { drug: "ezetimibe", strength: "10 mg", dose: "10 mg", plan: "titrate" }).passed).toBe(true);
  });

  it("never passes simvastatin with a cobicistat-boosted regimen, and reviews boosted atorvastatin", () => {
    const r = mark("lipids-hiv-interactions", { drug: "simvastatin", strength: "20 mg", dose: "20 mg" });
    expect(r.passed).toBe(false);
    expect(r.drugChoice?.status).toBe("unsafe");
    expect(r.critical.join(" ")).toMatch(/cobicistat/);
    expect(mark("lipids-hiv-interactions", { drug: "atorvastatin", strength: "10 mg", dose: "10 mg" }).drugChoice?.status).toBe("review");
    expect(mark("lipids-hiv-interactions", { drug: "pitavastatin", strength: "4 mg", dose: "4 mg" }).passed).toBe(true);
  });

  it("applies the interaction rules as pure functions", () => {
    expect(lipidInteractions("simvastatin", 40, ["amlodipine"]).critical).toHaveLength(1);
    expect(lipidInteractions("simvastatin", 20, ["amlodipine"]).critical).toHaveLength(0);
    expect(lipidInteractions("simvastatin", 10, ["clarithromycin"]).critical).toHaveLength(1);
    expect(lipidInteractions("rosuvastatin", 5, ["ciclosporin"]).critical).toHaveLength(1);
    expect(lipidInteractions("gemfibrozil", 600, ["statin"]).critical).toHaveLength(1);
    expect(lipidInteractions("bempedoic acid", 180, ["simvastatin-over-40mg"]).critical).toHaveLength(1);
    expect(lipidInteractions("atorvastatin", 20, ["amlodipine"]).critical).toHaveLength(0);
    expect(strengthMg("Atorvastatin 20mg tablets")).toBe(20);
    expect(mark("lipids-ezetimibe-bempedoic", { drug: "gemfibrozil", strength: "600 mg", dose: "600 mg" }).drugChoice?.status).toBe("unsafe");
  });

  it("requires every safety step: missing checks, monitoring or information fail", () => {
    expect(mark("lipids-starting-statin", { checks: lipidSafetyChecks.slice(1) }).passed).toBe(false);
    expect(mark("lipids-starting-statin", { monitoring: "Lipids only" }).passed).toBe(false);
    expect(markLipidPrescription("lipids-starting-statin", full("lipids-starting-statin"), []).passed).toBe(false);
    expect(mark("lipids-starting-statin", { doseVerified: false }).passed).toBe(false);
  });
});

describe("per-topic unlock and counts", () => {
  const progress = (decisions: Record<string, string>) => ({ revealed: [], decisions, decisionRecords: [], notes: "" });
  const allBest = (id: string) => Object.fromEntries(lipidCases.find((c) => c.id === id)!.decisions.map((d) => [d.id, d.options.find((o) => o.quality === "best")!.id]));

  it("derives Lipids counts from data with cases 1–2 open", () => {
    expect(coreCasesFor("lipids")).toHaveLength(lipidCases.length);
    expect(comparisonCasesFor("lipids")).toHaveLength(0);
    expect(caseCountLabel("lipids")).toBe(`${lipidCases.length}-case pathway`);
    const none = new Set<string>();
    expect(lipidCases.map((c) => caseUnlocked(c.id, none, false))).toEqual([true, true, false, false, false, false]);
    expect(lipidCases.every((c) => caseUnlocked(c.id, none, true))).toBe(true);
    expect(unlockHint(lipidCases[2]!.id, none)).toBe("Complete cases 1–2 to unlock");
  });

  it("completes a lipid case safely only with best decisions and, where there is one, a passed prescription", () => {
    const [c1, c2, c3] = lipidCases;
    const cases = { [c1!.id]: progress(allBest(c1!.id)), [c2!.id]: progress(allBest(c2!.id)) };
    const noRx = safelyCompletedIds({ cases, prescribingAttempts: [] });
    expect(noRx.has(c1!.id)).toBe(true);
    expect(noRx.has(c2!.id)).toBe(false);
    expect(caseUnlocked(c3!.id, noRx, false)).toBe(false);
    const result = mark(c2!.id);
    const withRx = safelyCompletedIds({ cases, prescribingAttempts: [{ caseId: c2!.id, at: "", draft: full(c2!.id), sought: sought(c2!.id), result }] });
    expect(withRx.has(c2!.id)).toBe(true);
    expect(caseUnlocked(c3!.id, withRx, false)).toBe(true);
    expect(caseUnlocked(lipidCases[3]!.id, withRx, false)).toBe(false);
    const state = { cases, prescribingAttempts: [], prescriptionDrafts: {} } as never;
    const statuses = Object.fromEntries(lipidCases.map((c) => [c.id, caseStatus(c.id, state, withRx, false)])) as Record<string, CaseStatus>;
    expect(nextCaseId(statuses, "lipids")).toBe(c3!.id);
  });

  it("keeps hypertension counts and routes unchanged", () => {
    expect(coreCasesFor("hypertension")).toEqual(coreCases);
    expect(caseCountLabel()).toBe(caseCountLabel("hypertension"));
    expect(caseCountLabel()).toMatch(/^\d+-case pathway \+ \d+ optional comparisons$/);
    expect(hypertensionCases.every((c) => topicOf(c.id) === "hypertension")).toBe(true);
    expect(sectionFor("/practicelab/lipids")?.id).toBe("cases");
    expect(sectionFor("/practicelab/lipids/lipids-cholesterol-high")?.id).toBe("cases");
  });
});
