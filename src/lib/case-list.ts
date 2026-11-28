// One case list per topic: the guided core pathway, then (hypertension only) optional same-BP comparisons.
// Counts are always derived from the case data; the unlocking rule is academyUnlocked().
import { hypertensionCases, type PathwayCase } from "./data";
import { academyUnlocked } from "./prescribing";
import { isContrastCase } from "./treatment-context";
import { lipidCases } from "./lipid-cases";
import { lipidRxFor } from "./lipid-prescribing";
import { getTopic, DEFAULT_TOPIC, type TopicId } from "./topics";
import type { AppState } from "./store";

export const topicCases: Record<TopicId, PathwayCase[]> = { hypertension: hypertensionCases, lipids: lipidCases };

/** Topic a case belongs to; hypertension for any case without one. */
export const topicOf = (caseId: string): TopicId => (lipidCases.some((c) => c.id === caseId) ? "lipids" : DEFAULT_TOPIC);
export const casesInTopicOf = (caseId: string) => topicCases[topicOf(caseId)];
export const findCase = (caseId: string) => topicCases[topicOf(caseId)].find((c) => c.id === caseId);

export const coreCases: PathwayCase[] = hypertensionCases.filter((c) => !isContrastCase(c.id));
export const comparisonCases: PathwayCase[] = hypertensionCases.filter((c) => isContrastCase(c.id));
export const coreCasesFor = (topic: TopicId = DEFAULT_TOPIC) => topicCases[topic].filter((c) => !isContrastCase(c.id));
export const comparisonCasesFor = (topic: TopicId = DEFAULT_TOPIC) => topicCases[topic].filter((c) => isContrastCase(c.id));

/** Short learner-facing summary, e.g. "17-case pathway + 5 optional comparisons". */
export function caseCountLabel(topic: TopicId = DEFAULT_TOPIC) {
  const core = coreCasesFor(topic).length, n = comparisonCasesFor(topic).length;
  return n === 0 ? `${core}-case pathway` : `${core}-case pathway + ${n} optional comparison${n === 1 ? "" : "s"}`;
}

const FIRST_FOUR = ["foundation", "intermediate", "advanced", "complex"];

/** Lipids: best choice at every decision, plus a passed prescription where the case includes one. */
function lipidCaseSafe(c: PathwayCase, state: Pick<AppState, "cases" | "prescribingAttempts">) {
  const decisionsBest = c.decisions.every((d) => d.options.find((o) => o.id === state.cases[c.id]?.decisions[d.id])?.quality === "best");
  return decisionsBest && (!lipidRxFor(c.id) || state.prescribingAttempts.some((a) => a.caseId === c.id && a.result.passed));
}

/** Cases completed safely: best choice at every decision (first four) or a passed prescribing plan; lipids use lipidCaseSafe. */
export function safelyCompletedIds(state: Pick<AppState, "cases" | "prescribingAttempts">) {
  return new Set([
    ...hypertensionCases
      .filter((c) =>
        FIRST_FOUR.includes(c.id)
          ? c.decisions.every((d) => d.options.find((o) => o.id === state.cases[c.id]?.decisions[d.id])?.quality === "best")
          : state.prescribingAttempts.some((a) => a.caseId === c.id && a.result.passed),
      )
      .map((c) => c.id),
    ...lipidCases.filter((c) => lipidCaseSafe(c, state)).map((c) => c.id),
  ]);
}

const idsOf = (caseId: string) => casesInTopicOf(caseId).map((c) => c.id);

/** Same rule the case page enforces: comparisons and the topic's first cases are open; later cases need all earlier ones. */
export function caseUnlocked(caseId: string, completed: Set<string>, educator: boolean) {
  const ids = idsOf(caseId);
  const i = ids.indexOf(caseId);
  return isContrastCase(caseId) || i < getTopic(topicOf(caseId)).openAtStart || academyUnlocked(i, completed, ids, educator);
}

/** Case numbers (1-based) of earlier core cases still to complete before this one opens. */
export function missingBefore(caseId: string, completed: Set<string>) {
  const ids = idsOf(caseId);
  const i = ids.indexOf(caseId);
  return ids.slice(0, Math.max(0, i)).flatMap((id, k) => (completed.has(id) ? [] : [k + 1]));
}

/** Plain instruction for a locked card, e.g. "Complete case 4 to unlock". */
export function unlockHint(caseId: string, completed: Set<string>) {
  const missing = missingBefore(caseId, completed);
  if (missing.length === 0) return "";
  if (missing.length === 1) return `Complete case ${missing[0]} to unlock`;
  const first = missing[0], last = missing[missing.length - 1];
  if (last - first + 1 === missing.length) return `Complete cases ${first}–${last} to unlock`;
  if (missing.length <= 3) return `Complete cases ${missing.slice(0, -1).join(", ")} and ${last} to unlock`;
  return `Complete the ${missing.length} earlier open cases (from case ${first}) to unlock`;
}

// ---- Learner status and list filters (display only; never changes the unlocking rule) ----

export type CaseStatus = "locked" | "not-started" | "in-progress" | "completed";
export type CaseFilter = "all" | "todo" | "in-progress" | "completed";
export const caseFilters: { id: CaseFilter; label: string }[] = [
  { id: "all", label: "All" }, { id: "todo", label: "To do" }, { id: "in-progress", label: "In progress" }, { id: "completed", label: "Completed" },
];
export const caseStatusLabel: Record<CaseStatus, string> = {
  locked: "Locked", "not-started": "Not started", "in-progress": "In progress", completed: "Completed safely",
};

type ProgressState = Pick<AppState, "cases" | "prescribingAttempts" | "prescriptionDrafts">;

/** Any saved work on this case: a revealed finding, a committed decision, a saved draft or a prescribing attempt. */
export function caseStarted(caseId: string, state: ProgressState) {
  const p = state.cases[caseId];
  return Boolean(p && (p.revealed.length || Object.keys(p.decisions).length || p.completedAt))
    || Boolean(state.prescriptionDrafts?.[caseId])
    || state.prescribingAttempts.some((a) => a.caseId === caseId);
}

/** Status shown on a case row. Locked wins (the case page will not open it), then completed safely, then started. */
export function caseStatus(caseId: string, state: ProgressState, completed: Set<string>, educator: boolean): CaseStatus {
  if (!caseUnlocked(caseId, completed, educator)) return "locked";
  if (completed.has(caseId)) return "completed";
  return caseStarted(caseId, state) ? "in-progress" : "not-started";
}

/** Whether a status belongs under a filter chip. "To do" covers cases not yet started, open or locked. */
export function matchesFilter(status: CaseStatus, filter: CaseFilter) {
  if (filter === "all") return true;
  if (filter === "todo") return status === "not-started" || status === "locked";
  return status === filter;
}

/** Number of cases under each filter chip. */
export function filterCounts(statuses: CaseStatus[]): Record<CaseFilter, number> {
  return Object.fromEntries(caseFilters.map((f) => [f.id, statuses.filter((s) => matchesFilter(s, f.id)).length])) as Record<CaseFilter, number>;
}

/** Where to resume: the first core-pathway case that is open and not yet completed safely. */
export function nextCaseId(statuses: Record<string, CaseStatus>, topic: TopicId = DEFAULT_TOPIC) {
  return coreCasesFor(topic).find((c) => statuses[c.id] === "not-started" || statuses[c.id] === "in-progress")?.id;
}
