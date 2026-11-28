// Learner-facing numbers derived only from real activity saved on this device. No fixed values.
import { hypertensionCase, hypertensionCases } from "./data";
import type { AppState } from "./store";

type StatsState = Pick<AppState, "events" | "cases" | "prescribingAttempts" | "attempts" | "caseCompletedAt" | "reflection" | "consultationLearning">;

const dayKey = (d: Date) => (Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
const localDay = (iso: string) => dayKey(new Date(iso));

/** Distinct local calendar days on which the learner did something recorded in state. */
export function activityDays(state: StatsState) {
  const stamps = [
    ...state.events.map((e) => e.at),
    ...Object.values(state.cases).flatMap((p) => [...p.decisionRecords.map((r) => r.at), p.completedAt ?? ""]),
    ...state.prescribingAttempts.map((a) => a.at),
    ...state.attempts.map((a) => a.at),
  ];
  return new Set(stamps.filter(Boolean).map(localDay).filter(Boolean));
}

/** Consecutive active days ending today (or yesterday, so a streak survives until today's session). */
export function learningStreak(state: StatsState, now = new Date()) {
  const days = activityDays(state);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(day))) { streak += 1; day.setDate(day.getDate() - 1); }
  return streak;
}

/** Pathway cases with every decision committed. */
export function completedCases(state: StatsState) {
  return hypertensionCases.filter((c) => state.cases[c.id]?.completedAt);
}

/** Estimated learning minutes: the published estimate of each completed case. */
export function completedCaseMinutes(state: StatsState) {
  return completedCases(state).reduce((sum, c) => sum + c.minutes, 0) + (state.caseCompletedAt ? hypertensionCase.minutes : 0);
}

export function completedCaseCount(state: StatsState) {
  return completedCases(state).length + (state.caseCompletedAt ? 1 : 0);
}

export function reflectionCount(state: StatsState) {
  return (state.reflection.learned.trim() ? 1 : 0) + state.consultationLearning.length;
}
