// Care-plan steps of the prescribing pilot (DRAFT — pending clinical review): safety checks tied to the
// evidence in the case, follow-up as separate actions (what, when, who, how), and patient resources matched
// to the plan. The marking rules are unchanged: these screens write the same fields the marking reads.
import type { PathwayCase } from "./data";

/** Where the evidence for a safety check lives in the case. `result` can be opened here; `ask` has to be obtained from the patient. */
export interface SafetyEvidence { check: string; label: string; actionId?: string; kind: "result" | "ask" | "confirm"; note?: string }
const evidenceMap: SafetyEvidence[] = [
  { check: "kidney", label: "Kidney function", actionId: "bloods", kind: "result" },
  { check: "potassium", label: "Potassium", actionId: "bloods", kind: "result" },
  { check: "sodium", label: "Sodium", actionId: "bloods", kind: "result" },
  { check: "interactions", label: "OTC medicines and interactions", actionId: "otc", kind: "ask" },
  { check: "standing", label: "Standing BP and falls risk", actionId: "standing", kind: "ask" },
  { check: "allergy", label: "Allergies", kind: "confirm", note: "No known drug allergies on the record." },
  { check: "contraindications", label: "Contraindications", kind: "confirm", note: "Check your plan against her conditions and results." },
  { check: "pregnancy", label: "Pregnancy", kind: "confirm" },
  { check: "scope", label: "Within my scope of practice", kind: "confirm" },
  { check: "formulary", label: "Local formulary", kind: "confirm" },
];
export type SafetyStatus = "reviewed" | "open-result" | "still-needed" | "confirm";
/** One row per safety check for this case, with its evidence (if the case has any) and its status. */
export function safetyRows(c: PathwayCase, checks: string[], revealed: string[], ticked: string[]) {
  return checks.map((check) => {
    const e = evidenceMap.find((x) => x.check === check) ?? { check, label: check, kind: "confirm" as const };
    const action = e.actionId ? c.actions.find((a) => a.id === e.actionId) : undefined;
    const status: SafetyStatus = !action ? (ticked.includes(check) ? "reviewed" : "confirm") : revealed.includes(action.id) && ticked.includes(check) ? "reviewed" : e.kind === "result" || revealed.includes(action.id) ? "open-result" : "still-needed";
    return { ...e, action, status };
  });
}
export const statusLabel: Record<SafetyStatus, string> = { reviewed: "Reviewed", "open-result": "Open result", "still-needed": "Still needed", confirm: "Confirm" };

export interface FollowUp { what: string; when: string; who: string; how: string }
export const emptyFollowUp = (): FollowUp => ({ what: "", when: "", who: "", how: "" });
export const followUpWhat = ["Home BP log", "Clinic BP check", "Repeat U&Es (renal function, potassium, sodium)", "Standing BP", "Symptoms and side effects"];
export const followUpWhen: [string, number][] = [["Today or tomorrow", 1], ["Within 3 days", 3], ["Within 1 week", 7], ["In 2 weeks", 14], ["In 4 weeks", 28], ["In 3 months", 90]];
export const followUpWho = ["GP practice review with a named clinician", "Practice pharmacist clinic", "Community pharmacy BP check, reported to the practice", "Specialist team, with the practice informed", "The patient, at home"];
export const followUpHow = ["Face to face", "Telephone", "Blood test at the practice", "Home monitoring, results sent in"];
export const followUpComplete = (f: FollowUp) => Boolean(f.what && f.when && f.who && f.how);
/** The fields the existing marking reads, derived from the follow-up actions. */
export function followUpFields(items: FollowUp[]) {
  const done = items.filter(followUpComplete);
  const days = done.map((f) => followUpWhen.find(([l]) => l === f.when)?.[1] ?? 0).filter(Boolean);
  const clinician = done.find((f) => f.who !== "The patient, at home") ?? done[0];
  return { monitorDays: days.length ? Math.min(...days) : 0, monitoring: done.map((f) => f.what).join("; "), followup: clinician?.who ?? "" };
}

/** Patient resources, offered only when they match something in the plan. */
export interface PlanResource { id: string; title: string; source: string; why: string; url: string }
const resources: (PlanResource & { when: (items: FollowUp[]) => boolean })[] = [
  { id: "bhf-home-bp", title: "How to measure your blood pressure at home", source: "British Heart Foundation", why: "Supports the home BP plan", url: "https://www.bhf.org.uk/informationsupport/heart-matters-magazine/medical/tests/blood-pressure-measuring-at-home", when: (i) => i.some((f) => f.what === "Home BP log") },
  { id: "bhf-bp-diary", title: "Printable blood pressure chart and diary", source: "British Heart Foundation", why: "Helps record home readings", url: "https://www.bhf.org.uk/informationsupport/heart-matters-magazine/medical/tests/blood-pressure-measuring-at-home/blood-pressure-diary", when: (i) => i.some((f) => f.what === "Home BP log") },
  { id: "bihs-hbpm", title: "Home blood pressure monitoring resources", source: "British and Irish Hypertension Society", why: "Validated monitors and home monitoring guidance", url: "https://bihsoc.org/resource_category/hbpm/", when: (i) => i.some((f) => f.what === "Home BP log") },
];
export const resourcesFor = (items: FollowUp[] = []): PlanResource[] => resources.filter((r) => r.when(items.filter(followUpComplete))).map(({ when: _when, ...r }) => r);
