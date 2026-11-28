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
export interface CaseProgress { revealed: string[]; decisions: Record<string, string>; decisionRecords: { decisionId: string; optionId: string; sought: string[]; at: string }[]; notes: string; completedAt?: string }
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
  settings: { profession: string; role: string; region: string; organisation: string; advisor: string; largeText: boolean; reduceMotion: boolean; analytics: boolean };
}

const initial: AppState = {
  lunchtime: emptyLunchtimeProgress(),
  caseLabRequests: {},
  cases: {}, monographAnswers: {}, prescriptionDrafts:{}, prescribingAttempts:[], journalAppraisals:{}, formularyId:"demo",
  role: "learner", forceOffline: false, revealed: [], decisions: {}, notes: "", sourcesOpened: [], advisorUse: [],
  threads: seedThreads, attempts: [], missions: {}, reflection: { learned: "", knowledge: "", differently: "", evidence: "" },
  consultationLearning: [],
  recall: { status: "scheduled" }, confidence: { assessment: 75, reasoning: 70, pharmacology: 80, monitoring: 60, safety: 65, documentation: 70 }, downloads: {}, events: [], lastSynced: "2026-11-14T08:02:00Z",
  settings: { profession: "pharm", role: "PCN Clinical Pharmacist", region: "North West", organisation: "Example ICB", advisor: "coach", largeText: false, reduceMotion: false, analytics: true },
};

const KEY = "state-v1";

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initial);
  const [ready, setReady] = useState(false);
  const [netOnline, setNetOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const online = netOnline && !state.forceOffline;

  useEffect(() => {
    idbGet<AppState>(KEY).then((s) => { if (s) setState({ ...initial, ...s }); setReady(true); }).catch(() => setReady(true));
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

export function bestAttempt(a: Attempt[]) { return a.reduce<Attempt | undefined>((b, x) => (!b || x.pct > b.pct ? x : b), undefined); }
