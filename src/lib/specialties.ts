// Specialty registry: the "cards inside cards" structure of Cases (Specialty → Topic → Lessons).
// Single source of truth for which topics sit under which specialty. Lessons, counts and progress are
// always derived from the case data (src/lib/case-list.ts) and release state from src/lib/topics.ts:
// a topic is openable only when it has lessons (a registered topic) the viewer may see; otherwise
// it is shown as "Coming soon", optionally with a released Quick Gem.
import { Bean, Droplets, Gauge, HeartPulse, Heart, Droplet, Activity, type LucideIcon } from "lucide-react";
import type { AppState } from "./store";
import type { PathwayCase, RoleId } from "./data";
import { getGem, type Gem } from "./gems";
import { coreCasesFor, topicCases, caseStatus, nextCaseId, safelyCompletedIds, type CaseStatus } from "./case-list";
import { isDraftTopic, isEducatorView, itemVisible, topicVisible, type TopicId } from "./topics";
import { visibleNavigator, type Navigator } from "./navigators";

export type SpecialtyId = "cardiovascular" | "endocrinology" | "renal";

export interface SpecialtyTopic {
  /** Stable id for the card (equals the TopicId when the topic has lessons). */
  id: string;
  name: string;
  /** One-line focus shown on the topic card. */
  focus: string;
  icon: LucideIcon;
  /** The registered PracticeLab topic holding its lessons; absent while the topic is coming soon. */
  topic?: TopicId;
  /** Quick Gem for this topic, surfaced on the card when the viewer may see it. */
  gemId?: string;
}

export interface Specialty {
  id: SpecialtyId;
  name: string;
  blurb: string;
  icon: LucideIcon;
  color: "blue" | "gold" | "emerald" | "purple";
  topics: SpecialtyTopic[];
}

export const specialties: Specialty[] = [
  {
    id: "cardiovascular", name: "Cardiovascular", blurb: "Blood pressure, cholesterol and heart failure in primary care.", icon: HeartPulse, color: "blue",
    topics: [
      { id: "hypertension", name: "Hypertension", focus: "Diagnose, start and step up treatment, monitor and escalate.", icon: Gauge, topic: "hypertension", gemId: "hypertension-assessment" },
      { id: "lipids", name: "Lipids", focus: "Assess CVD risk, start a statin, check response and escalate.", icon: Droplet, topic: "lipids", gemId: "lipids-on-one-screen" },
      { id: "heart-failure", name: "Heart failure", focus: "Diagnosis, the four pillars and safe titration.", icon: Heart },
    ],
  },
  {
    id: "endocrinology", name: "Endocrinology", blurb: "Diabetes and other hormone conditions.", icon: Droplets, color: "purple",
    topics: [
      { id: "type-2-diabetes", name: "Type 2 diabetes", focus: "Diagnosis, first steps, review and same-day red flags.", icon: Activity, gemId: "type-2-diabetes-review" },
    ],
  },
  {
    id: "renal", name: "Renal", blurb: "Chronic kidney disease and kidney-safe prescribing.", icon: Bean, color: "emerald",
    topics: [
      { id: "ckd", name: "Chronic kidney disease", focus: "Staging, ACR, renoprotection and dose adjustment.", icon: Bean },
    ],
  },
];

export const getSpecialty = (id: string) => specialties.find((s) => s.id === id);

/** The specialty a registered topic sits under. */
export const specialtyOf = (topic: TopicId) => specialties.find((s) => s.topics.some((t) => t.topic === topic))!;
export const specialtyTopicOf = (topic: TopicId) => specialtyOf(topic).topics.find((t) => t.topic === topic)!;

/** Openable: the topic has lessons and the viewer may see them (draft topics only in the educator view). */
export const topicOpen = (t: SpecialtyTopic, role: RoleId) => Boolean(t.topic && topicVisible(t.topic, role));
/** Draft badge only on openable draft topics (educator view). */
export const topicShowsDraft = (t: SpecialtyTopic, role: RoleId) => topicOpen(t, role) && isDraftTopic(t.topic);
/** The topic's Quick Gem if the viewer may see it (a released Gem shows even while its topic is draft). */
export function topicGem(t: SpecialtyTopic, role: RoleId): Gem | undefined {
  const g = t.gemId ? getGem(t.gemId) : undefined;
  return g && itemVisible(g, role) ? g : undefined;
}

/** The topic's "Help me decide" navigator, shown on an openable topic card only when the viewer may see it. */
export const topicNavigator = (t: SpecialtyTopic, role: RoleId): Navigator | undefined => (topicOpen(t, role) ? visibleNavigator(t.topic, role) : undefined);

export const openTopics = (s: Specialty, role: RoleId) => s.topics.filter((t) => topicOpen(t, role));
export const specialtyOpen = (s: Specialty, role: RoleId) => openTopics(s, role).length > 0;

type ProgressState = Pick<AppState, "cases" | "prescribingAttempts" | "prescriptionDrafts">;

export interface TopicProgress { lessons: number; core: number; done: number; upNext?: { case: PathwayCase; number: number } }

/** Lessons, core cases completed safely and where to resume, all derived from the case data and saved progress. */
export function topicProgress(topic: TopicId, state: ProgressState, role: RoleId): TopicProgress {
  const completed = safelyCompletedIds(state);
  const core = coreCasesFor(topic);
  const statuses = Object.fromEntries(topicCases[topic].map((c) => [c.id, caseStatus(c.id, state, completed, isEducatorView(role))])) as Record<string, CaseStatus>;
  const nextId = nextCaseId(statuses, topic);
  const i = core.findIndex((c) => c.id === nextId);
  return { lessons: topicCases[topic].length, core: core.length, done: core.filter((c) => completed.has(c.id)).length, ...(i >= 0 ? { upNext: { case: core[i]!, number: i + 1 } } : {}) };
}

/** Progress across the specialty's topics the viewer can open (for a learner: its live topics). */
export function specialtyProgress(s: Specialty, state: ProgressState, role: RoleId) {
  const ps = openTopics(s, role).map((t) => topicProgress(t.topic!, state, role));
  return { topicsWithLessons: ps.length, done: ps.reduce((n, p) => n + p.done, 0), core: ps.reduce((n, p) => n + p.core, 0) };
}

/** Released Quick Gems for coming-soon content, e.g. "Quick Gem available" on a closed specialty card. */
export const comingSoonGems = (s: Specialty, role: RoleId) => s.topics.filter((t) => !topicOpen(t, role)).flatMap((t) => { const g = topicGem(t, role); return g ? [g] : []; });

/** Specialty for a Gem, via the topic card that lists it (Library grouping). */
export const specialtyOfGem = (gemId: string) => specialties.find((s) => s.topics.some((t) => t.gemId === gemId));
