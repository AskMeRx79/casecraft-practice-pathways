import { useState } from "react";
import { Lightbulb, BookOpenCheck, Stethoscope } from "lucide-react";
import type { ConsultationLearning } from "@/lib/consultation-learning";
import { Chip } from "@/components/kit";
import { Button } from "@/components/ui/button";

export const CPD_QUESTIONS = [
  ["learned", "What did I learn?"],
  ["knowledge", "What knowledge did I update?"],
  ["differently", "What will I do differently?"],
  ["evidence", "How will I evidence impact?"],
] as const;

type Learning = Omit<ConsultationLearning, "id" | "importedAt">;

/** Read-only view of one consultation's learning. All text is rendered as plain text. */
export function ConsultationLearningCard({ learning, showReflection = true }: { learning: Learning; showReflection?: boolean }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {learning.tags.map((t) => <Chip key={t} tone="primary">{t}</Chip>)}
        {learning.consultationType && <Chip>{learning.consultationType}</Chip>}
        <Chip tone="navy">From Consultation Scribe</Chip>
      </div>

      {showReflection && (
        <dl className="space-y-3">
          {CPD_QUESTIONS.map(([k, q]) => (
            <div key={k}>
              <dt className="text-sm font-semibold text-navy">{q}</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-sm">{learning.cpd[k] || "—"}</dd>
            </div>
          ))}
        </dl>
      )}

      {learning.knowledgeGaps.length > 0 && (
        <section aria-label="Knowledge-gap prompts">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-navy"><Lightbulb className="size-4" /> Knowledge-gap prompts</h3>
          <ul className="space-y-2">
            {learning.knowledgeGaps.map((g, i) => (
              <li key={i} className="rounded-lg border-l-4 border-education bg-muted/40 px-3 py-2 text-sm">
                <p className="font-semibold">{g.topic}</p>
                {g.why && <p>{g.why}</p>}
                {g.guidance && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><BookOpenCheck className="size-3.5" /> Read: {g.guidance}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {learning.teachingCase.questions.length > 0 && <TeachingCase tc={learning.teachingCase} />}
    </div>
  );
}

function TeachingCase({ tc }: { tc: Learning["teachingCase"] }) {
  const [picked, setPicked] = useState<Record<number, number>>({});
  return (
    <section aria-label="Teaching case">
      <h3 className="mb-1 flex items-center gap-2 text-sm font-extrabold text-navy"><Stethoscope className="size-4" /> Teaching case{tc.title ? `: ${tc.title}` : ""}</h3>
      {tc.setting && <p className="text-xs text-muted-foreground">{tc.setting} · anonymised</p>}
      {tc.vignette && <p className="mt-2 whitespace-pre-wrap text-sm">{tc.vignette}</p>}
      <ol className="mt-3 space-y-4">
        {tc.questions.map((q, qi) => {
          const choice = picked[qi];
          const answered = choice !== undefined;
          return (
            <li key={qi} className="text-sm">
              <p className="font-semibold">Q{qi + 1}. {q.question}</p>
              <div className="mt-2 grid gap-1.5" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                {q.options.map((o, oi) => {
                  const state = !answered ? "" : oi === q.answer ? "border-success bg-success-soft" : oi === choice ? "border-destructive bg-destructive-soft" : "opacity-70";
                  return (
                    <Button key={oi} type="button" variant="outline" role="radio" aria-checked={choice === oi} disabled={answered}
                      className={`h-auto justify-start whitespace-normal py-2 text-left font-normal disabled:opacity-100 ${state}`}
                      onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}>
                      <span className="mr-2 font-semibold">{String.fromCharCode(65 + oi)}.</span>{o}
                    </Button>
                  );
                })}
              </div>
              {answered && (
                <p className={`mt-2 rounded-md px-3 py-2 ${choice === q.answer ? "bg-success-soft" : "bg-destructive-soft"}`}>
                  <strong>{choice === q.answer ? "Correct. " : `Best answer: ${String.fromCharCode(65 + q.answer)}. `}</strong>{q.explanation}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {Object.keys(picked).length > 0 && (
        <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setPicked({})}>Try again</Button>
      )}
    </section>
  );
}
