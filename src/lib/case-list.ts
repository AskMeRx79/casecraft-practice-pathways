// One case list for learners: the guided core pathway, then optional same-BP comparisons.
// Counts are always derived from the case data; the unlocking rule is academyUnlocked().
import { hypertensionCases, type PathwayCase } from "./data";
import { academyUnlocked } from "./prescribing";
import { isContrastCase } from "./treatment-context";
import type { AppState } from "./store";

export const coreCases: PathwayCase[] = hypertensionCases.filter((c) => !isContrastCase(c.id));
export const comparisonCases: PathwayCase[] = hypertensionCases.filter((c) => isContrastCase(c.id));

/** Short learner-facing summary, e.g. "17-case pathway + 5 optional comparisons". */
export function caseCountLabel() {
  const n = comparisonCases.length;
  return `${coreCases.length}-case pathway + ${n} optional comparison${n === 1 ? "" : "s"}`;
}

const FIRST_FOUR = ["foundation", "intermediate", "advanced", "complex"];

/** Cases completed safely: best choice at every decision (first four) or a passed prescribing plan. */
export function safelyCompletedIds(state: Pick<AppState, "cases" | "prescribingAttempts">) {
  return new Set(
    hypertensionCases
      .filter((c) =>
        FIRST_FOUR.includes(c.id)
          ? c.decisions.every((d) => d.options.find((o) => o.id === state.cases[c.id]?.decisions[d.id])?.quality === "best")
          : state.prescribingAttempts.some((a) => a.caseId === c.id && a.result.passed),
      )
      .map((c) => c.id),
  );
}

const ids = hypertensionCases.map((c) => c.id);

/** Same rule the case page enforces: comparisons and the first four are open; later cases need all earlier ones. */
export function caseUnlocked(caseId: string, completed: Set<string>, educator: boolean) {
  const i = ids.indexOf(caseId);
  return isContrastCase(caseId) || i < 4 || academyUnlocked(i, completed, ids, educator);
}

/** Case numbers (1-based) of earlier core cases still to complete before this one opens. */
export function missingBefore(caseId: string, completed: Set<string>) {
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
