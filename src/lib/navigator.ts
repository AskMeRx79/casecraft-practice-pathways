// Shared "Help me decide" engine: a topic's pathway as a tree of questions and recommendations, walked one
// decision at a time. Pure data and functions; the shared renderer (src/components/navigator/HelpMeDecide.tsx)
// only walks a tree. Each topic supplies its own tree (e.g. src/lib/lipid-navigator.ts,
// src/lib/hypertension-navigator.ts); the registry with release state lives in src/lib/navigators.ts.
import type { Governance } from "./topics";

export interface NavStage { id: string; label: string; /** Question a learner can start from directly (e.g. a review). */ entry?: string }
export interface NavAnswer { id: string; label: string; hint?: string; next: string }
/**
 * A practical "what to order and what you're looking for" list, e.g. the target organ damage work-up.
 * `collapsed` shows it behind a disclosure so the card stays short where it is only a reminder.
 */
export interface NavChecklist { title: string; intro?: string; rows: { test: string; lookFor: string }[]; footnote?: string; source: string; collapsed?: boolean }
export interface NavQuestion { kind: "question"; id: string; stage: string; prompt: string; help?: string; checklist?: NavChecklist; answers: NavAnswer[] }
export interface NavSource { id: string; label: string; url: string }
/** A drug chip that opens the BNF page; `text` carries a dose only where the repo already states one. */
export interface NavDrugChip { id: string; text: string; href: string }
/** A one-line note in a recommendation (e.g. lifestyle), optionally behind its own release gate. */
export interface NavLine { text: string; source: string; governance?: Governance }
export interface NavRecommendation {
  kind: "recommendation"; id: string; stage: string;
  /** The action, with **bold** emphasis. */
  action: string;
  /** BNF-linked drug chips. */
  drugs?: NavDrugChip[];
  /** Shown under the chips, e.g. "check the BNF for dose". */
  drugNote?: string;
  check: string;
  /** Practical checklist (e.g. tests to order), shown under "Check". */
  checklist?: NavChecklist;
  /** Lifestyle line shown in the card (rendered only where its governance allows). */
  lifestyle?: NavLine;
  why: string[];
  sources: NavSource[];
  /** Where to continue after this recommendation. */
  next?: { label: string; to: string };
  governance?: Governance;
}
export type NavNode = NavQuestion | NavRecommendation;

export interface NavTree {
  id: string;
  start: string;
  stages: NavStage[];
  nodes: NavNode[];
  /** Short hint under the map (e.g. "Already on a statin? Tap …"). */
  mapHint?: string;
  /** "See the official visual" links (link only). */
  officialVisuals: { label: string; url: string }[];
}

export const nodeMap = (nodes: NavNode[]) => Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<string, NavNode>;

/** Walk the tree from a start node through a list of answer ids; returns the visited node ids. */
export function walkTree(map: Record<string, NavNode>, answers: string[], start: string): string[] {
  const path = [start];
  for (const a of answers) {
    const n = map[path[path.length - 1]!];
    if (n?.kind !== "question") throw new Error(`No question at ${path[path.length - 1]}`);
    const next = n.answers.find((x) => x.id === a);
    if (!next) throw new Error(`No answer ${a} at ${n.id}`);
    path.push(next.next);
  }
  return path;
}

/**
 * Where tapping a map stage goes: back to the last visited node in that stage, otherwise that stage's
 * own entry question (a fresh start there), otherwise nowhere (stage not reached yet).
 */
export function jumpInTree(map: Record<string, NavNode>, stages: NavStage[], history: string[], stage: string): string[] | undefined {
  for (let i = history.length - 1; i >= 0; i--) if (map[history[i]!]?.stage === stage) return history.slice(0, i + 1);
  const entry = stages.find((s) => s.id === stage)?.entry;
  return entry ? [entry] : undefined;
}

/** Bound helpers for one tree. */
export function treeHelpers(tree: NavTree) {
  const map = nodeMap(tree.nodes);
  return {
    map,
    getNode: (id: string) => map[id],
    walk: (answers: string[], start = tree.start) => walkTree(map, answers, start),
    jumpTo: (history: string[], stage: string) => jumpInTree(map, tree.stages, history, stage),
  };
}

/** Structural checks shared by every tree's tests: no dangling links, every recommendation cites a source. */
export function treeProblems(tree: NavTree): string[] {
  const map = nodeMap(tree.nodes);
  const out: string[] = [];
  if (!map[tree.start]) out.push(`missing start ${tree.start}`);
  for (const s of tree.stages) if (s.entry && !map[s.entry]) out.push(`stage ${s.id} entry ${s.entry} missing`);
  for (const n of tree.nodes) {
    if (!tree.stages.some((s) => s.id === n.stage)) out.push(`${n.id}: unknown stage ${n.stage}`);
    if (n.kind === "question") { for (const a of n.answers) if (!map[a.next]) out.push(`${n.id} → ${a.next}`); }
    else {
      if (n.sources.length === 0) out.push(`${n.id}: no sources`);
      if (n.next && !map[n.next.to]) out.push(`${n.id} next → ${n.next.to}`);
    }
  }
  return out;
}
