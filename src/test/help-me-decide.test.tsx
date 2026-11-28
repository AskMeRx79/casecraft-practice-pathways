import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import routeTreeSrc from "@/routeTree.gen.ts?raw";

const h = vi.hoisted(() => ({ saved: undefined as unknown }));
vi.mock("@/lib/idb", () => ({ idbGet: async () => h.saved, idbSet: async () => undefined }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, params, className }: { children: React.ReactNode; to: string; params?: Record<string, string>; className?: string }) => (
    <a className={className} href={params ? Object.entries(params).reduce((p, [k, v]) => p.replace(`$${k}`, v), to) : to}>{children}</a>
  ),
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
}));

import { DRAFT_BADGE, getTopic, PENDING_REVIEW, releaseGovernance } from "@/lib/topics";
import { HYPERTENSION_NAVIGATOR_RELEASE, LIPIDS_NAVIGATOR_RELEASE, navigatorFor, navigatorIsDraft, navigators, navigatorVisible, visibleNavigator } from "@/lib/navigators";
import { treeProblems, type NavRecommendation } from "@/lib/navigator";
import { HTN_LIFESTYLE_LINE, htnHelpers, htnNodes, hypertensionTree } from "@/lib/hypertension-navigator";
import { lipidTree } from "@/lib/lipid-navigator";
import { lipidLifestyleLine } from "@/lib/lipid-lifestyle";
import { getSpecialty, specialties, topicNavigator } from "@/lib/specialties";
import { AppProvider, loadSavedState, SEED_CLEANUP } from "@/lib/store";
import { SpecialtyPage } from "@/components/Specialties";
import { Academy } from "@/components/Academy";
import { HelpMeDecide } from "@/components/navigator/HelpMeDecide";
import { Route as HtnHelpRoute } from "@/routes/practicelab.hypertension.help-me-decide";
import { Route as LipidsHelpRoute } from "@/routes/practicelab.lipids.help-me-decide";

type R = { options: { component: () => React.ReactElement } };
const page = (r: unknown) => (r as R).options.component;
const asRole = (role: "learner" | "supervisor") => { h.saved = loadSavedState({ migrations: [SEED_CLEANUP], role }); };
const open = (C: () => React.ReactElement) => render(<AppProvider><C /></AppProvider>);
beforeEach(() => { h.saved = undefined; });

const htn = navigatorFor("hypertension")!;
const lipids = navigatorFor("lipids")!;
const endOf = (answers: string[], start?: string) => htnHelpers.getNode(htnHelpers.walk(answers, start).at(-1)!) as NavRecommendation;
const chipIds = (r: NavRecommendation) => (r.drugs ?? []).map((d) => d.id);

describe("navigator registry and generic gating", () => {
  it("registers one navigator per topic with its own release switch and governance (Lipids draft, Hypertension released)", () => {
    expect(navigators.map((n) => [n.topic, n.path])).toEqual([["lipids", "/practicelab/lipids/help-me-decide"], ["hypertension", "/practicelab/hypertension/help-me-decide"]]);
    expect(LIPIDS_NAVIGATOR_RELEASE).toEqual({ status: "draft" });
    expect(HYPERTENSION_NAVIGATOR_RELEASE).toEqual({ status: "approved", on: "2026-11-28" });
    expect(lipids.governance).toMatchObject({ status: "draft", reviewedBy: PENDING_REVIEW });
    expect(htn.governance).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
    expect(navigatorIsDraft(lipids)).toBe(true);
    expect(navigatorIsDraft(htn)).toBe(false);
    for (const n of navigators) {
      for (const k of ["source", "checked", "reviewedBy", "reviewDue"] as const) expect(n.governance[k].length, `${n.topic} ${k}`).toBeGreaterThan(3);
      expect(treeProblems(n.tree), n.topic).toEqual([]);
      expect(routeTreeSrc).toContain(`'${n.path}'`);
    }
  });

  it("Lipids is unchanged: educator-only while the Lipids topic is draft", () => {
    expect(getTopic("lipids").status).toBe("draft");
    expect(navigatorVisible(lipids, "learner")).toBe(false);
    expect(navigatorVisible(lipids, "supervisor")).toBe(true);
    // Even an approved navigator stays hidden while its topic is draft.
    expect(navigatorVisible({ ...lipids, governance: releaseGovernance("x", { status: "approved", on: "2027-01-01" }) }, "learner")).toBe(false);
  });

  it("Hypertension navigator: released (live topic + approved switch), so visible for learners and educators with no draft state", () => {
    expect(getTopic("hypertension").status).toBe("live");
    expect(navigatorVisible(htn, "learner")).toBe(true);
    expect(navigatorVisible(htn, "supervisor")).toBe(true);
    expect(visibleNavigator("hypertension", "learner")).toBe(htn);
    expect(visibleNavigator("hypertension", "supervisor")).toBe(htn);
    expect(navigatorIsDraft(htn)).toBe(false);
  });

  it("the navigator gate still works: a draft switch on a live topic hides it from learners and keeps it for educators as draft", () => {
    const draft = { ...htn, governance: releaseGovernance(htn.governance.source, { status: "draft" }) };
    expect(draft.governance).toMatchObject({ status: "draft", reviewedBy: PENDING_REVIEW });
    expect(navigatorVisible(draft, "learner")).toBe(false);
    expect(navigatorVisible(draft, "supervisor")).toBe(true);
    expect(navigatorIsDraft(draft)).toBe(true);
  });

  it("topic cards offer Help me decide only when that topic's navigator is visible", () => {
    const cv = getSpecialty("cardiovascular")!;
    const t = (id: string) => cv.topics.find((x) => x.id === id)!;
    expect(topicNavigator(t("hypertension"), "learner")?.topic).toBe("hypertension");
    expect(topicNavigator(t("lipids"), "learner")).toBeUndefined();
    expect(topicNavigator(t("hypertension"), "supervisor")?.topic).toBe("hypertension");
    expect(topicNavigator(t("lipids"), "supervisor")?.topic).toBe("lipids");
    for (const s of specialties) for (const x of s.topics.filter((y) => !y.topic)) expect(topicNavigator(x, "supervisor")).toBeUndefined();
  });

  it("learners: Help me decide on the Hypertension topic card and header only (not on Lipids)", async () => {
    asRole("learner");
    const s = open(() => <SpecialtyPage s={getSpecialty("cardiovascular")!} />);
    await screen.findByRole("list", { name: "Cardiovascular topics" });
    const card = s.container.querySelector("[data-topic-card='hypertension']") as HTMLElement;
    expect(within(card).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/hypertension/help-me-decide");
    expect(screen.getAllByRole("link", { name: "Help me decide" }).map((x) => x.getAttribute("href"))).toEqual(["/practicelab/hypertension/help-me-decide"]);
    expect((s.container.querySelector("[data-topic-card='lipids']") as HTMLElement).textContent).not.toMatch(/Help me decide/);
    s.unmount();
    open(() => <Academy />);
    const header = (await screen.findByRole("heading", { name: "Hypertension Prescribing Academy" })).closest("header")!;
    expect(within(header).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/hypertension/help-me-decide");
  });

  it("educators: the Hypertension card and list header link to its navigator", async () => {
    asRole("supervisor");
    const s = open(() => <SpecialtyPage s={getSpecialty("cardiovascular")!} />);
    await screen.findByRole("list", { name: "Cardiovascular topics" });
    const card = s.container.querySelector("[data-topic-card='hypertension']") as HTMLElement;
    expect(within(card).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/hypertension/help-me-decide");
    s.unmount();
    open(() => <Academy />);
    const header = (await screen.findByRole("heading", { name: "Hypertension Prescribing Academy" })).closest("header")!;
    expect(within(header).getByRole("link", { name: "Help me decide" })).toHaveAttribute("href", "/practicelab/hypertension/help-me-decide");
  });
});

describe("hypertension tree (NICE NG136 / NG203)", () => {
  it.each([
    ["50 y, no diabetes, not Black African/Caribbean → ACEi/ARB", ["no", "no", "no"], "r-step1-raas", ["ramipril", "losartan"]],
    ["60 y, no diabetes → CCB", ["no", "yes"], "r-step1-ccb", ["amlodipine", "indapamide"]],
    ["Black African/Caribbean 50 y, no diabetes → CCB", ["no", "no", "yes"], "r-step1-ccb", ["amlodipine", "indapamide"]],
    ["T2DM, not Black African/Caribbean → ACEi/ARB", ["yes", "no"], "r-step1-raas", ["ramipril", "losartan"]],
    ["T2DM, Black African/Caribbean → ARB preferred", ["yes", "yes"], "r-step1-arb", ["losartan"]],
    ["CKD ACR >30, HF or pregnancy → different pathway", ["other"], "r-different", []],
  ])("step 1: %s", (_l, answers, end, drugs) => {
    const r = endOf(answers, "q-t2dm");
    expect(r.id).toBe(end);
    expect(chipIds(r)).toEqual(drugs);
  });

  it("T2DM leads to ACEi/ARB at any age (age is not asked)", () => {
    expect(htnHelpers.walk(["yes"], "q-t2dm")).toEqual(["q-t2dm", "q-origin-dm"]);
  });

  it.each([
    ["clinic <140/90", ["lt140"], "r-normal"],
    ["clinic ≥140/90 → ABPM (HBPM if unsuitable)", ["ge140"], "r-abpm"],
    ["≥180/120 with papilloedema → same-day referral", ["ge180", "retina"], "r-same-day"],
    ["≥180/120 with life-threatening symptoms → same-day referral", ["ge180", "symptoms"], "r-same-day"],
    ["≥180/120 suspected phaeochromocytoma → same-day referral", ["ge180", "phaeo"], "r-same-day"],
    ["≥180/120, target organ damage → treat now", ["ge180", "none", "yes"], "r-severe-tod"],
    ["≥180/120, no damage → repeat within 7 days", ["ge180", "none", "no"], "r-severe-repeat"],
  ])("confirm: %s", (_l, answers, end) => {
    expect(endOf(answers).id).toBe(end);
  });

  it("same-day referral is a refer card and the ABPM card says HBPM if unsuitable", () => {
    expect(endOf(["ge180", "retina"]).action).toMatch(/\*\*Refer\*\*.*same-day specialist/);
    expect(endOf(["ge140"]).action).toMatch(/ABPM.*HBPM.*unsuitable/);
    expect(endOf(["ge140"]).next?.to).toBe("q-stage");
  });

  it.each([
    ["below 135/85 → not confirmed", ["lt135"], "r-not-confirmed"],
    ["stage 2 → treat at any age", ["s2"], "r-stage2"],
    ["stage 1, under 80, QRISK ≥10% etc. → offer", ["s1", "under80", "yes"], "r-stage1-treat"],
    ["stage 1, under 80, none → lifestyle, consider if under 60", ["s1", "under80", "no"], "r-stage1-discuss"],
    ["stage 1, 80+ → consider if >150/90", ["s1", "80plus"], "r-stage1-80"],
  ])("stage/treat: %s", (_l, answers, end) => {
    expect(endOf(answers, "q-stage").id).toBe(end);
  });

  it("uses the Gem's QRISK ≥10% threshold and stage bands", () => {
    const q = htnHelpers.getNode("q-stage1-risk")!;
    expect(q.kind === "question" && q.help).toMatch(/QRISK 10-year risk of 10% or more/);
    const stage = htnHelpers.getNode("q-stage")!;
    expect(stage.kind === "question" && stage.answers.map((a) => a.label)).toEqual(["Below 135/85", "135/85 to 149/94", "150/95 or higher"]);
  });

  it.each([
    ["on ACEi/ARB → add CCB or thiazide-like", ["raas"], "r-step2-raas", ["amlodipine", "indapamide"]],
    ["on CCB → add ACEi/ARB or thiazide-like", ["ccb"], "r-step2-ccb", ["ramipril", "losartan", "indapamide"]],
    ["two drugs → triple therapy", ["two"], "r-step3", ["ramipril", "losartan", "amlodipine", "indapamide"]],
    ["step 4, K+ 4.2 (≤4.5) → spironolactone", ["three", "yes", "le45"], "r-spironolactone", ["spironolactone"]],
    ["step 4, K+ 4.8 (>4.5) → alpha- or beta-blocker", ["three", "yes", "gt45"], "r-alpha-beta", ["doxazosin", "bisoprolol"]],
    ["step 4 not confirmed → confirm resistance first", ["three", "no"], "r-confirm-resistant", []],
  ])("step up: %s", (_l, answers, end, drugs) => {
    const r = endOf(answers, "q-step");
    expect(r.id).toBe(end);
    expect(chipIds(r)).toEqual(drugs);
  });

  it("step 4 cards say seek specialist advice if still uncontrolled", () => {
    for (const id of ["r-spironolactone", "r-alpha-beta"]) expect((htnHelpers.getNode(id) as NavRecommendation).check).toMatch(/seek specialist advice/);
  });

  it.each([
    ["under80", /below 140\/90.*below 135\/85/], ["80plus", /below 150\/90.*below 145\/85/], ["ckd", /below 130\/80.*70 mg\/mmol/],
  ])("targets: %s", (a, re) => {
    const r = endOf([a], "q-target");
    expect(r.action).toMatch(re);
    expect(r.sources.length).toBeGreaterThan(0);
  });

  it("every recommendation cites sources and carries released governance; RAAS/diuretic cards check U&E and potassium", () => {
    for (const n of htnNodes) {
      if (n.kind !== "recommendation") continue;
      expect(n.sources.length, n.id).toBeGreaterThan(0);
      for (const s of n.sources) expect(s.url).toMatch(/^https:\/\//);
      expect(n.governance).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
      for (const k of ["source", "checked", "reviewedBy", "reviewDue"] as const) expect(n.governance![k].length, `${n.id} ${k}`).toBeGreaterThan(3);
    }
    for (const id of ["r-step1-raas", "r-step1-arb", "r-step2-ccb"]) expect((htnHelpers.getNode(id) as NavRecommendation).check).toMatch(/U&E.*potassium/);
    for (const id of ["r-step2-raas", "r-step3", "r-spironolactone"]) expect((htnHelpers.getNode(id) as NavRecommendation).check).toMatch(/potassium/);
  });

  it("drug chips are BNF links without doses ('check the BNF'); family origin is self-reported", () => {
    for (const n of htnNodes) if (n.kind === "recommendation" && n.drugs) {
      expect(n.drugNote, n.id).toMatch(/check the BNF/);
      for (const d of n.drugs) { expect(d.href).toMatch(/^https:\/\/bnf\.nice\.org\.uk\/drugs\/[a-z-]+\/$/); expect(d.text).not.toMatch(/\d\s*mg/); }
    }
    for (const id of ["q-origin", "q-origin-dm"]) { const q = htnHelpers.getNode(id)!; expect(q.kind === "question" && q.help).toMatch(/Self-reported.*Never infer/); }
  });

  it("every 'treat' recommendation carries the lifestyle line consistent with the hypertension Gem", () => {
    const treat = htnNodes.filter((n): n is NavRecommendation => n.kind === "recommendation" && n.stage === "treat");
    expect(treat.map((n) => n.id).sort()).toEqual(["r-severe-tod", "r-stage1-80", "r-stage1-discuss", "r-stage1-treat", "r-stage2"]);
    for (const n of treat) expect(n.lifestyle?.text).toBe(HTN_LIFESTYLE_LINE);
    for (const w of ["salt", "alcohol", "activity", "weight", "smoking"]) expect(HTN_LIFESTYLE_LINE).toContain(w);
    expect(hypertensionTree.stages.map((s) => s.label)).toEqual(["Confirm diagnosis", "Stage", "Treat?", "Step 1", "Step up (2–4)", "Targets & review"]);
  });

  it("Lipids tree keeps its stages and start on the shared engine", () => {
    expect(lipidTree.start).toBe("q-cvd");
    expect(lipidTree.stages).toHaveLength(6);
  });
});

describe("hypertension: practical target organ damage checklist", () => {
  const node = (id: string) => htnNodes.find((n) => n.id === id)!;
  it("q-tod shows the work-up visibly: what to order and what each test looks for", () => {
    const c = node("q-tod").checklist!;
    expect(c.collapsed).toBe(false);
    expect(c.source).toMatch(/NG136/);
    const tests = c.rows.map((r) => r.test).join(" | ");
    for (const t of ["Urine ACR", "Urine dipstick", "U&E with eGFR", "HbA1c", "Lipids", "Fundoscopy", "12-lead ECG"]) expect(tests).toContain(t);
    for (const r of c.rows) { expect(r.test.trim()).not.toBe(""); expect(r.lookFor.trim()).not.toBe(""); }
    const lookFor = c.rows.map((r) => r.lookFor).join(" ");
    for (const v of ["3 mg/mmol", "below 60", "48 mmol/mol", "QRISK3", "LVH"]) expect(lookFor).toContain(v);
  });
  it("the same checklist is a tap away wherever target organ damage comes up", () => {
    for (const id of ["r-abpm", "r-severe-repeat", "q-stage1-risk"]) {
      const c = (node(id) as { checklist?: { collapsed?: boolean; rows: unknown } }).checklist!;
      expect(c.collapsed).toBe(true);
      expect(c.rows).toBe(node("q-tod").checklist!.rows);
    }
  });
  it("renders on the page: visible on q-tod, behind a disclosure on the ABPM card", async () => {
    asRole("learner");
    open(page(HtnHelpRoute));
    await screen.findByRole("heading", { name: "What is the clinic blood pressure?" });
    fireEvent.click(screen.getByRole("button", { name: /^180\/120/ }));
    fireEvent.click(screen.getByRole("button", { name: "None of these" }));
    const list = document.querySelector("[data-nav-node='q-tod'] [data-nav-checklist]") as HTMLElement;
    expect(list).toBeVisible();
    expect(within(list).getByText(/Urine ACR/)).toBeVisible();
    expect(within(list).getByText(/Left ventricular hypertrophy/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    fireEvent.click(screen.getByRole("button", { name: /140\/90 to 179\/119/ }));
    const card = document.querySelector("[data-nav-node='r-abpm']") as HTMLElement;
    expect(card.querySelector("[data-nav-checklist]")).not.toBeVisible();
    fireEvent.click(within(card).getByRole("button", { name: /Target organ damage: what to order/ }));
    expect(card.querySelector("[data-nav-checklist]")).toBeVisible();
  });
});

describe("Help me decide pages", () => {
  const HtnPage = page(HtnHelpRoute);
  const LipidsPage = page(LipidsHelpRoute);

  it("learners: the hypertension navigator page works, with no draft badge (60 y, no diabetes → CCB)", async () => {
    asRole("learner");
    const p = open(HtnPage);
    expect(await screen.findByRole("heading", { level: 1, name: "Help me decide" })).toBeVisible();
    expect(screen.queryByText(DRAFT_BADGE)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Step 1/ }));
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.getByRole("heading", { level: 2, name: /calcium-channel blocker/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Amlodipine \(CCB\): BNF page/ })).toHaveAttribute("href", "https://bnf.nice.org.uk/drugs/amlodipine/");
    expect(p.container.querySelector("[data-draft-badge]")).toBeNull();
  });

  it("learners: the Lipids navigator page is still not available (draft topic and switch)", async () => {
    asRole("learner");
    const p = open(LipidsPage);
    expect(await screen.findByRole("heading", { name: "This topic is not available yet" })).toBeVisible();
    expect(p.container.textContent).not.toMatch(/statin|Help me decide/i);
  });

  it("educators: walk the hypertension navigator to a CCB without a draft badge, with BNF chips and trail", async () => {
    asRole("supervisor");
    open(HtnPage);
    expect(await screen.findByRole("heading", { level: 1, name: "Help me decide" })).toBeVisible();
    expect(screen.queryByText(DRAFT_BADGE)).toBeNull();
    expect(within(screen.getByRole("navigation", { name: "Breadcrumb" })).getByRole("link", { name: "Hypertension" })).toHaveAttribute("href", "/practicelab/hypertension");
    expect(screen.getByRole("heading", { name: "What is the clinic blood pressure?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Step 1/ }));
    expect(screen.getByRole("heading", { name: "Type 2 diabetes?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes" }));
    expect(screen.getByRole("heading", { level: 2, name: /calcium-channel blocker/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Amlodipine \(CCB\): BNF page/ })).toHaveAttribute("href", "https://bnf.nice.org.uk/drugs/amlodipine/");
    expect(document.querySelector("[data-nav-node='r-step1-ccb']")!.textContent).toMatch(/check the BNF/);
    expect(within(screen.getByRole("region", { name: "Your answers" })).getByText("Aged 55 or over?")).toBeVisible();
  });

  it("educators: stage 2 shows the lifestyle line; Back and Start again work", async () => {
    asRole("supervisor");
    open(HtnPage);
    await screen.findByRole("heading", { name: "What is the clinic blood pressure?" });
    fireEvent.click(screen.getByRole("button", { name: /140\/90 to 179\/119/ }));
    fireEvent.click(screen.getByRole("button", { name: /Next: stage/ }));
    fireEvent.click(screen.getByRole("button", { name: /150\/95 or higher/ }));
    expect(screen.getByRole("heading", { level: 2, name: /Stage 2/ })).toBeVisible();
    expect(document.querySelector("[data-nav-lifestyle]")!.textContent).toMatch(/Lifestyle for everyone.*salt/);
    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    expect(screen.getByRole("heading", { name: "What is the ABPM or HBPM average?" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Start again/ }));
    expect(screen.getByRole("heading", { name: "What is the clinic blood pressure?" })).toBeVisible();
  });

  it("educators: Lipids primary prevention shows the released lifestyle line from the Gem wording (navigator itself draft)", async () => {
    asRole("supervisor");
    open(LipidsPage);
    await screen.findByRole("heading", { name: "Established cardiovascular disease?" });
    fireEvent.click(screen.getByRole("button", { name: "No" }));
    fireEvent.click(screen.getByRole("button", { name: /10% or more/ }));
    const line = document.querySelector("[data-nav-lifestyle]") as HTMLElement;
    expect(line.textContent).toMatch(/Lifestyle for everyone: stop smoking, cardioprotective diet, 150 min\/week activity, alcohol ≤14 units\/week \(NICE NG238/);
    expect(within(line).queryByText(DRAFT_BADGE)).toBeNull();
    // The Lipids navigator itself is still draft: its header carries the badge.
    const header = screen.getByRole("heading", { level: 1, name: "Help me decide" }).closest("header")!;
    expect(within(header).getByText(DRAFT_BADGE)).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    fireEvent.click(screen.getByRole("button", { name: /Below 10%/ }));
    expect(document.querySelector("[data-nav-lifestyle]")).not.toBeNull();
  });
  it("the lifestyle-line gate still works: a draft line is hidden for learners and badged for educators", async () => {
    const draftLine = lipidLifestyleLine({ status: "draft" });
    expect(draftLine.governance).toMatchObject({ status: "draft", reviewedBy: PENDING_REVIEW });
    // A released navigator on a live topic whose stage 2 card carries a draft lifestyle line.
    const tree = { ...hypertensionTree, nodes: hypertensionTree.nodes.map((x) => (x.kind === "recommendation" && x.id === "r-stage2" ? { ...x, lifestyle: draftLine } : x)) };
    const nav = { ...htn, tree };
    const walk = async () => {
      await screen.findByRole("heading", { name: "What is the clinic blood pressure?" });
      fireEvent.click(screen.getByRole("button", { name: /140\/90 to 179\/119/ }));
      fireEvent.click(screen.getByRole("button", { name: /Next: stage/ }));
      fireEvent.click(screen.getByRole("button", { name: /150\/95 or higher/ }));
      expect(screen.getByRole("heading", { level: 2, name: /Stage 2/ })).toBeVisible();
    };
    asRole("learner");
    const l = open(() => <HelpMeDecide navigator={nav} />);
    await walk();
    expect(document.querySelector("[data-nav-lifestyle]")).toBeNull();
    expect(screen.queryByText(DRAFT_BADGE)).toBeNull();
    l.unmount();
    asRole("supervisor");
    open(() => <HelpMeDecide navigator={nav} />);
    await walk();
    const line = document.querySelector("[data-nav-lifestyle]") as HTMLElement;
    expect(line.textContent).toMatch(/Lifestyle for everyone: stop smoking/);
    expect(within(line).getByText(DRAFT_BADGE)).toBeVisible();
  });
});
