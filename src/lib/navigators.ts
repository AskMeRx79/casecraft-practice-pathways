// "Help me decide" registry: one pathway navigator per topic, next to the topic registry (src/lib/topics.ts).
// Each navigator has its own release switch, so it can be released independently of its topic. A navigator
// is visible only if its topic is visible AND (the navigator is approved OR the viewer is in the educator
// view); draft navigators show the "Draft — pending clinical review" badge. Trees live in their own modules
// on the shared engine (src/lib/navigator.ts) and render through one shared component.
import type { RoleId } from "./data";
import { lipidTree } from "./lipid-navigator";
import { HYPERTENSION_NAVIGATOR_RELEASE, hypertensionTree } from "./hypertension-navigator";
import type { NavTree } from "./navigator";
import { isDraftTopic, partIsDraft, partVisible, releaseGovernance, topicVisible, type Governance, type ReleaseSwitch, type TopicId } from "./topics";

/**
 * RELEASE SWITCHES, one per navigator. While `{ status: "draft" }` the navigator is educator-only (and, for a
 * draft topic, also waits for the topic). After clinical sign-off change the ONE value to
 * `{ status: "approved", on: "YYYY-MM-DD" }` (the sign-off date).
 */
export const LIPIDS_NAVIGATOR_RELEASE = { status: "draft" } as ReleaseSwitch;
/** Defined beside its tree (src/lib/hypertension-navigator.ts) so recommendation governance follows it too. */
export { HYPERTENSION_NAVIGATOR_RELEASE };

export interface Navigator {
  topic: TopicId;
  path: "/practicelab/lipids/help-me-decide" | "/practicelab/hypertension/help-me-decide";
  eyebrow: string;
  intro: string;
  tree: NavTree;
  governance: Governance;
}

export const navigators: Navigator[] = [
  { topic: "lipids", path: "/practicelab/lipids/help-me-decide", eyebrow: "Lipids · Pathway navigator", tree: lipidTree,
    intro: "The lipid pathway one decision at a time. The map shows where you are; tap a step to go back to it.",
    governance: releaseGovernance("NICE NG238; NICE CG71; NICE TA385, TA694, TA733; NHS England lipid summary", LIPIDS_NAVIGATOR_RELEASE) },
  { topic: "hypertension", path: "/practicelab/hypertension/help-me-decide", eyebrow: "Hypertension · Pathway navigator", tree: hypertensionTree,
    intro: "The NICE hypertension pathway one decision at a time. The map shows where you are; tap a step to go back to it.",
    governance: releaseGovernance("NICE NG136 (2019, updated 2023); NICE NG203 (CKD targets); CKS Hypertension", HYPERTENSION_NAVIGATOR_RELEASE) },
];

export const navigatorFor = (topic: TopicId | undefined) => navigators.find((n) => n.topic === topic);

/** Topic visible AND (navigator approved OR educator view). */
export const navigatorVisible = (n: Navigator, role: RoleId) => topicVisible(n.topic, role) && partVisible(n, role);

/** The topic's navigator if the viewer may see it. */
export function visibleNavigator(topic: TopicId | undefined, role: RoleId): Navigator | undefined {
  const n = navigatorFor(topic);
  return n && navigatorVisible(n, role) ? n : undefined;
}

/** Draft badge while either the navigator or its topic is unreleased. */
export const navigatorIsDraft = (n: Navigator) => partIsDraft(n) || isDraftTopic(n.topic);
