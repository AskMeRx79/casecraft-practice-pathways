import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AppContext as C, type AppContextValue as Ctx } from './app-context';
import { idbGet, idbSet } from "./idb";
import { seedThreads, type AdvisorThread, type RoleId } from "./data";
import type { PrescriptionDraft, PrescribingAttempt } from "./prescribing";
import type { LabRequest } from './lab-request';
import { emptyLunchtimeProgress, type LunchtimeProgress } from './lunchtime';
import type { ConsultationLearning } from './consultation-learning';

export interface SyncEvent { id: string; type: string; at: string; detail: string; synced: boolean }
export interface Attempt { answers: number[]; pct: number; passed: boolean; at: string }
export interface MissionState { status: "pending" | "applied" | "not_yet" | "na"; reflection?: string; impact?: string; at?: string }
/** `mode` and `reflection` are recorded per attempt by the Guided/Assessment pilot (src/lib/assessment-pilot.ts); the reflection is never scored. */
export interface CaseProgress { revealed: string[]; decisions: Record<string, string>; decisionRecords: { decisionId: string; optionId: string; sought: string[]; at: string; mode?: "guided" | "assessment"; reflection?: string; /** The finding the learner cited as most influential (scored in Assessment mode). */ cited?: string; /** Dialogue assessment pilot: questions asked before submitting, how each cited answer bears on the choice, stated confidence, further information wanted, and seconds taken (reported, never scored). */ dialogue?: boolean; asked?: string[]; repeats?: string[]; reasoning?: { itemId: string; bearing: "supports" | "weakens" }[]; confidence?: string; needs?: string; seconds?: number; /** Optional typed or dictated note at the moment of submitting (for the supervisor; not scored). */ plan?: string; /** The actions and safety-net advice the learner chose when closing the consultation. */ planPicks?: string[]; netPicks?: string[] }[]; notes: string; completedAt?: string; mode?: "guided" | "assessment"; /** Assessment through the dialogue (draft pilot) instead of the classic assessment screen. */ dialogue?: boolean; /** Questions asked again (dialogue assessment). */ coachRepeats?: string[]; /** Results visit (case 1 pilot): the option the learner chose when the patient came back. */ reviewChoice?: string; /** The option chosen at the later review (three months on). */ laterChoice?: string; /** Clinic visit: whether the learner decided this patient needs a prescription today. Absent on older attempts. */ rxDecision?: "prescribe" | "none"; /** Local-practice questions from the take-away card: known, or to ask a senior colleague. */ practiceChecks?: Record<string, "know" | "ask">; /** When the learner first asked or opened something in this attempt. */ startedAt?: string; /** Observations the learner chose to take in the visit (draft pilot). */ observations?: import("./assessment-pilot").ObservationsTaken; explanation?: string; /** Coached mode: ids of the question-bank items picked, in order. */ coachPicks?: string[] }
export const emptyCaseProgress = (): CaseProgress => ({ revealed: [], decisions: {}, decisionRecords: [], notes: "" });
export function retryCaseDecision(p: CaseProgress, decisionId: string): CaseProgress {
  const decisions = { ...p.decisions }; delete decisions[decisionId];
  const { completedAt: _completedAt, ...rest } = p;
  return { ...rest, decisions };
}
export interface AppState {
  lunchtime: LunchtimeProgress;
  labRequest?: LabRequest;
  caseLabRequests: Record<string, LabRequest>;
  prescriptionDrafts: Record<string, PrescriptionDraft>;
  prescribingAttempts: PrescribingAttempt[];
  journalAppraisals: Record<string, { fields: Record<string,string>; conclusion:string; at:string }>;
  formularyId: string;
  cases: Record<string, CaseProgress>;
  monographAnswers: Record<string, number>;
  activeCaseId?: string;
  role: RoleId;
  forceOffline: boolean;
  revealed: string[];
  decisions: Record<string, string>;
  notes: string;
  sourcesOpened: { id: string; at: string }[];
  advisorUse: { decisionId: string; level: number; at: string }[];
  threads: AdvisorThread[];
  attempts: Attempt[];
  missions: Record<string, MissionState>;
  reflection: { learned: string; knowledge: string; differently: string; evidence: string };
  consultationLearning: ConsultationLearning[];
  recall: { status: "scheduled" | "due" | "completed"; answer?: number; scheduledAt?: string };
  downloads: Record<string, string>;
  events: SyncEvent[];
  lastSynced?: string;
  caseCompletedAt?: string;
  confidence: Record<string, number>;
  settings: { learnerName: string; profession: string; role: string; region: string; organisation: string; advisor: string; largeText: boolean; reduceMotion: boolean; analytics: boolean; introDismissed: boolean };
  /** One-time clean-ups already applied to this device's saved state. */
  migrations?: string[];
}

/** Marks the one-time clean-up of demo values earlier prototype builds seeded for every learner. */
export const SEED_CLEANUP = "clear-demo-seed-v1";
/** Marks the one-time switch of supervisor analytics sharing to opt-in (it used to default to on). */
export const ANALYTICS_OPT_IN = "analytics-opt-in-v1";

const initial: AppState = {
  lunchtime: emptyLunchtimeProgress(),
  caseLabRequests: {},
  cases: {}, monographAnswers: {}, prescriptionDrafts:{}, prescribingAttempts:[], journalAppraisals:{}, formularyId:"demo",
  role: "learner", forceOffline: false, revealed: [], decisions: {}, notes: "", sourcesOpened: [], advisorUse: [],
  threads: seedThreads, attempts: [], missions: {}, reflection: { learned: "", knowledge: "", differently: "", evidence: "" },
  consultationLearning: [],
  recall: { status: "scheduled" }, confidence: {}, downloads: {}, events: [],
  settings: { learnerName: "", profession: "", role: "", region: "", organisation: "", advisor: "coach", largeText: false, reduceMotion: false, analytics: false, introDismissed: false },
  migrations: [SEED_CLEANUP, ANALYTICS_OPT_IN],
};

/** Values earlier prototype builds seeded for every new learner; they were never real data. */
const OLD_SEED = {
  lastSynced: "2026-11-14T08:02:00Z",
  confidence: { assessment: 75, reasoning: 70, pharmacology: 80, monitoring: 60, safety: 65, documentation: 70 } as Record<string, number>,
  settings: { profession: "pharm", role: "PCN Clinical Pharmacist", region: "North West", organisation: "Example ICB" },
};
const sameRecord = (a: Record<string, unknown> | undefined, b: Record<string, unknown>) =>
  Boolean(a) && Object.keys(a!).length === Object.keys(b).length && Object.entries(b).every(([k, v]) => a![k] === v);

/**
 * Load saved state, clearing old demo seed values exactly once and only where they are unchanged.
 * Real progress (cases, attempts, reflections, events, downloads) is never touched.
 */
/** True when saved state shows the learner has already worked on a case (so needs no first-visit intro). */
export function hasCaseActivity(saved: Partial<AppState>) {
  return Object.values(saved.cases ?? {}).some((p) => p.revealed?.length || Object.keys(p.decisions ?? {}).length || p.completedAt)
    || Boolean(saved.prescribingAttempts?.length) || Boolean(saved.revealed?.length) || Object.keys(saved.decisions ?? {}).length > 0;
}

export function loadSavedState(saved: Partial<AppState>): AppState {
  const merged: AppState = { ...initial, ...saved, settings: { ...initial.settings, ...saved.settings } };
  // The first-visit introduction is for new learners: saved state from before it existed keeps it
  // hidden when the learner has already started a case. Profile can show it again.
  if (saved.settings?.introDismissed === undefined) merged.settings.introDismissed = hasCaseActivity(saved);
  const done = saved.migrations ?? [];
  let next: AppState = { ...merged, migrations: [...done] };
  // Sharing with a supervisor used to be on by default, so nobody actually chose it: switch it off
  // once. Learners can turn it back on in Profile, and that choice is then kept.
  if (!done.includes(ANALYTICS_OPT_IN)) {
    next = { ...next, settings: { ...next.settings, analytics: false }, migrations: [...next.migrations!, ANALYTICS_OPT_IN] };
  }
  if (done.includes(SEED_CLEANUP)) return next;
  next.migrations = [...next.migrations!, SEED_CLEANUP];
  if (saved.lastSynced === OLD_SEED.lastSynced) delete next.lastSynced;
  if (sameRecord(saved.confidence, OLD_SEED.confidence)) next.confidence = {};
  const st = saved.settings;
  if (st) {
    // Profession/region are only cleared when the whole seeded profile is untouched, since a real
    // learner may have chosen those values; role and organisation were placeholder identities.
    const untouched = Object.entries(OLD_SEED.settings).every(([k, v]) => st[k as keyof typeof st] === v);
    const settings = { ...next.settings };
    if (untouched) { settings.profession = ""; settings.region = ""; }
    if (st.role === OLD_SEED.settings.role) settings.role = "";
    if (st.organisation === OLD_SEED.settings.organisation) settings.organisation = "";
    next.settings = settings;
  }
  return next;
}

const KEY = "state-v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initial);
  const [ready, setReady] = useState(false);
  const [netOnline, setNetOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const online = netOnline && !state.forceOffline;

  useEffect(() => {
    idbGet<AppState>(KEY).then((s) => { if (s) setState(loadSavedState(s)); setReady(true); }).catch(() => setReady(true));
    setNetOnline(navigator.onLine);
    const on = () => setNetOnline(true), off = () => setNetOnline(false);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  useEffect(() => { if (ready) idbSet(KEY, state).catch(() => {}); }, [state, ready]);
  useEffect(() => {
    document.documentElement.classList.toggle("large-text", state.settings.largeText);
    document.documentElement.classList.toggle("reduce-motion", state.settings.reduceMotion);
  }, [state.settings.largeText, state.settings.reduceMotion]);

  // Flush queued progress events when connection returns.
  const pending = state.events.some((e) => !e.synced);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!online || !pending || !ready) return;
    setSyncing(true);
    timer.current = setTimeout(() => {
      const now = new Date().toISOString();
      setState((s) => ({ ...s, events: s.events.map((e) => ({ ...e, synced: true })), lastSynced: now }));
      setSyncing(false);
    }, 1200);
    return () => clearTimeout(timer.current);
  }, [online, pending, ready]);

  const update = useCallback<Ctx["update"]>((fn, event) => {
    setState((s) => {
      const next = fn(s);
      if (!event) return next;
      const ev: SyncEvent = { id: `${Date.now()}-${next.events.length}`, type: event.type, detail: event.detail, at: new Date().toISOString(), synced: false };
      return { ...next, events: [ev, ...next.events].slice(0, 200) };
    });
  }, []);
  const reset = useCallback(() => setState({ ...initial }), []);

  return <C.Provider value={{ state, ready, online, syncing, update, reset }}>{children}</C.Provider>;
}

export function useApp() {
  const c = useContext(C);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

/** Like useApp, but returns undefined outside the provider (for optional widgets such as Listen buttons). */
export function useOptionalApp() {
  return useContext(C) ?? undefined;
}

export function bestAttempt(a: Attempt[]) { return a.reduce<Attempt | undefined>((b, x) => (!b || x.pct > b.pct ? x : b), undefined); }
