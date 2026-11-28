// Topic registry: one record per PracticeLab topic. A topic's `status` is the single release switch.
// Draft topics (and every item that belongs to them) are shown only in the educator view, with a
// "Draft — pending clinical review" badge; learners on the default role never see them.
// To release Lipids after clinical sign-off, change its `status` below from "draft" to "live".
import type { RoleId } from "./data";

export type TopicId = "hypertension" | "lipids";
export type TopicStatus = "live" | "draft";

export interface Topic {
  id: TopicId;
  name: string;
  status: TopicStatus;
  /** Case list route. Hypertension keeps its original /practicelab list. */
  listPath: "/practicelab" | "/practicelab/lipids";
  /** Number of core cases open before any are completed safely. */
  openAtStart: number;
  /** Primary guideline line shown in the evidence drawer. */
  guidelineContext: string;
}

export const topics: Topic[] = [
  { id: "hypertension", name: "Hypertension", status: "live", listPath: "/practicelab", openAtStart: 4,
    guidelineContext: "NICE NG136 is the primary UK adult hypertension pathway. Use NG133 in pregnancy and NG203 for CKD-specific context. Specialist statements and trial targets may differ: compare eligibility, measurement and benefit–harm; never silently conflate them." },
  { id: "lipids", name: "Lipids", status: "draft", listPath: "/practicelab/lipids", openAtStart: 2,
    guidelineContext: "NICE NG238 is the primary UK pathway for CVD risk assessment and lipid modification; NICE CG71 covers familial hypercholesterolaemia and NICE technology appraisals cover non-statin options. Check the BNF/SPC for doses and interactions. Draft content pending clinical review." },
];

export const DEFAULT_TOPIC: TopicId = "hypertension";
export const DRAFT_BADGE = "Draft — pending clinical review";

export const getTopic = (id: TopicId) => topics.find((t) => t.id === id)!;

/** The educator view is any role other than the default learner role (Profile → Educator & demo settings). */
export const isEducatorView = (role: RoleId) => role !== "learner";

/** Live topics are visible to everyone; draft topics only in the educator view. */
export function topicVisible(id: TopicId | undefined, role: RoleId) {
  const t = getTopic(id ?? DEFAULT_TOPIC);
  return t.status === "live" || isEducatorView(role);
}

export const visibleTopics = (role: RoleId) => topics.filter((t) => topicVisible(t.id, role));

/** Keep only items whose topic the current role may see. Items without a topic belong to the live default. */
export function visibleItems<T extends { topic?: TopicId }>(items: T[], role: RoleId) {
  return items.filter((x) => topicVisible(x.topic, role));
}

export const isDraftTopic = (id: TopicId | undefined) => getTopic(id ?? DEFAULT_TOPIC).status === "draft";

/** Governance carried by every item of a topic (topic pattern: source, checked, reviewedBy, reviewDue). */
export interface Governance {
  source: string;
  checked: string;
  reviewedBy: string;
  reviewDue: string;
  status: "draft" | "approved";
}

export const PENDING_REVIEW = "Pending clinical review";
export const draftGovernance = (source: string): Governance => ({ source, checked: "2026-11-28", reviewedBy: PENDING_REVIEW, reviewDue: "2027-05-28", status: "draft" });
