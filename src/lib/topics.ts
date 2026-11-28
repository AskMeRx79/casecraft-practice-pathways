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
  /** Case list route (inside its specialty; see src/lib/specialties.ts). Case pages stay at <listPath>/$caseId. */
  listPath: "/practicelab/hypertension" | "/practicelab/lipids";
  /** Number of core cases open before any are completed safely. */
  openAtStart: number;
  /** Primary guideline line shown in the evidence drawer. */
  guidelineContext: string;
}

export const topics: Topic[] = [
  { id: "hypertension", name: "Hypertension", status: "live", listPath: "/practicelab/hypertension", openAtStart: 4,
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

export const isDraftTopic = (id: TopicId | undefined) => getTopic(id ?? DEFAULT_TOPIC).status === "draft";

/**
 * An individual item (e.g. a Quick Gem) can be released to learners after clinical sign-off while the
 * rest of its topic is still draft: set its governance.status to "approved" (see releasedGovernance).
 */
export const itemReleased = (x: { governance?: Governance }) => x.governance?.status === "approved";

/** Visible if its topic is live, it has been released individually, or the viewer is in the educator view. */
export const itemVisible = (x: { topic?: TopicId; governance?: Governance }, role: RoleId) =>
  topicVisible(x.topic, role) || itemReleased(x);

/** Shows the draft badge only while neither the topic nor the item itself has been released. */
export const itemIsDraft = (x: { topic?: TopicId; governance?: Governance }) => isDraftTopic(x.topic) && !itemReleased(x);

/**
 * Content-level release gate for one part of an item that learners can already see (e.g. one card of a
 * released Quick Gem, or the dose practice inside a topic). A part with draft governance renders only in
 * the educator view, with the draft badge; a part with no governance or governance.status "approved"
 * renders for everyone its parent is visible to.
 */
export const partReleased = (x: { governance?: Governance }) => !x.governance || x.governance.status === "approved";
export const partVisible = (x: { governance?: Governance }, role: RoleId) => partReleased(x) || isEducatorView(role);
export const partIsDraft = (x: { governance?: Governance }) => !partReleased(x);

/** Keep only items the current role may see. Items without a topic belong to the live default. */
export function visibleItems<T extends { topic?: TopicId; governance?: Governance }>(items: T[], role: RoleId) {
  return items.filter((x) => itemVisible(x, role));
}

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
/** Governance for an item released to learners by the clinical lead (release date recorded as the review). */
export const releasedGovernance = (source: string, released: string): Governance => ({ source, checked: "2026-11-28", reviewedBy: `Released by clinical lead, ${released}`, reviewDue: "2027-05-28", status: "approved" });

/**
 * A single-value release switch for one piece of content (e.g. LIPID_DOSES_RELEASE, LIPID_LIFESTYLE_RELEASE,
 * or a "Help me decide" navigator in src/lib/navigators.ts). `{ status: "draft" }` keeps it educator-only with
 * the draft badge; `{ status: "approved", on: "YYYY-MM-DD" }` (the sign-off date) releases it.
 */
export type ReleaseSwitch = { status: "draft" } | { status: "approved"; on: string };
/** Governance that follows a release switch. */
export const releaseGovernance = (source: string, release: ReleaseSwitch): Governance =>
  release.status === "approved" ? releasedGovernance(source, release.on) : draftGovernance(source);
