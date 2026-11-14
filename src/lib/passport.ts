import { assessmentQuestions, hypertensionCase, hypertensionCases, missions, competencies } from "./data";
import type { AppState } from "./store";
import { bestAttempt } from "./store";

const decisionMap: Record<string, string[]> = { d1: ["assessment", "reasoning"], d2: ["pharmacology", "safety", "reasoning"], d3: ["monitoring", "safety", "documentation"] };
const domainMap: Record<string, string[]> = { Monitoring: ["monitoring"], Pharmacology: ["pharmacology"], Safety: ["safety"], "Applied decision-making": ["reasoning", "assessment"] };
const qualityPts = { best: 20, acceptable: 10, unsafe: 0 } as const;

export function competencyScores(state: AppState) {
  const out: Record<string, { score: number; evidence: number }> = {};
  const add = (id: string, pts: number) => { out[id] ??= { score: 30, evidence: 0 }; out[id].score += pts; out[id].evidence += 1; };
  competencies.forEach((c) => (out[c.id] = { score: 0, evidence: 0 }));
  for (const d of hypertensionCase.decisions) {
    const o = d.options.find((x) => x.id === state.decisions[d.id]);
    if (o) decisionMap[d.id].forEach((c) => add(c, qualityPts[o.quality]));
  }
  if (state.revealed.length) add("assessment", Math.round((hypertensionCase.actions.filter((a) => a.key && state.revealed.includes(a.id)).length / hypertensionCase.actions.filter((a) => a.key).length) * 20));
  const best = bestAttempt(state.attempts);
  if (best) assessmentQuestions.forEach((q, i) => best.answers[i] === q.correct && domainMap[q.domain].forEach((c) => add(c, 8)));
  for (const m of missions) if (state.missions[m.id]?.status === "applied") add(m.competencyId, 15);
  if (state.reflection.learned) add("documentation", 10);
  for (const c of hypertensionCases) {
    const p = state.cases[c.id]; if (!p) continue;
    if(c.id!=="foundation"&&c.id!=="intermediate"&&c.id!=="advanced"&&c.id!=="complex")continue;
    for (const d of c.decisions) { const o = d.options.find(o => o.id === p.decisions[d.id]); if (o?.quality === "best") c.competencies.forEach(id => add(id, 5)); }
  }
  const map:Record<string,string>={assessment:'Assessment',reasoning:'Prescribing choice',pharmacology:'Dose / formulation',monitoring:'Monitoring',safety:'Safety checks',documentation:'Documentation','formulary-supply':'Formulary & Supply','administration-frailty':'Administration & Frailty'};
  for(const c of hypertensionCases){const passed=state.prescribingAttempts.filter(a=>a.caseId===c.id&&a.result.passed).at(-1);if(passed)for(const id of c.competencies){if(passed.result.scores[map[id]]===100)add(id,20);}}
  for (const k of Object.keys(out)) out[k].score = Math.min(100, out[k].score);
  return out;
}
