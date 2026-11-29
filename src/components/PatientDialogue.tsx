import type { CaseAction } from "@/lib/data";
import { ListenButton } from "./ListenButton";

/**
 * A requested-information answer shown as a short exchange: the learner's question, then the patient's
 * reply in their own words (with an AI voice where a clip exists), then the clinical note.
 */
export function PatientDialogue({ caseId, action }: { caseId: string; action: CaseAction }) {
  const lines = action.transcript ?? [];
  return (
    <div className="mt-3 max-w-prose space-y-2" data-dialogue={action.id}>
      {lines.map((l, i) => l.who === "learner"
        ? <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground"><span className="sr-only">You: </span>{l.text}</p>
        : <div key={i} className="w-fit max-w-[90%]">
            <p className="rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-sm"><span className="sr-only">Patient: </span>“{l.text}”</p>
            <ListenButton clipId={`dialogue:${caseId}:${action.id}`} text={l.text} label="Hear the answer" />
          </div>)}
      <p className="pt-1 text-sm"><span className="font-semibold text-navy">Clinical note: </span>{action.finding}</p>
    </div>
  );
}
