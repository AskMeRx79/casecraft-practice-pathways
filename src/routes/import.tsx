import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Inbox, ShieldCheck, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import { decodeLearningHash, learningId, type DecodeResult } from "@/lib/consultation-learning";
import { ConsultationLearningCard } from "@/components/ConsultationLearningCard";
import { PageHeader, Panel } from "@/components/kit";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/import")({
  head: () => ({ meta: [
    { title: "Import learning – Flexylen PracticeLab" },
    { name: "description", content: "Save learning from the Flexylen Consultation Scribe to your CPD record." },
    { name: "robots", content: "noindex" },
  ] }),
  component: ImportLearning,
});

function ImportLearning() {
  const { state, ready, update } = useApp();
  const navigate = useNavigate();
  const [result, setResult] = useState<DecodeResult | null>(null);

  // The package lives in the URL fragment, which is only readable in the browser.
  useEffect(() => { setResult(decodeLearningHash(window.location.hash)); }, []);

  if (!result || !ready) return <PageHeader eyebrow="Import" title="Reading your learning…" />;

  if (!result.ok) {
    return (
      <div>
        <PageHeader eyebrow="Import" title="Nothing to import" />
        <Panel title="This link could not be imported" icon={AlertTriangle} color="red">
          <p className="text-sm">{result.error}</p>
          <Button asChild variant="outline" className="mt-4"><Link to="/cpd">Go to CPD record</Link></Button>
        </Panel>
      </div>
    );
  }

  const learning = result.learning;
  const id = learningId(learning);
  const already = state.consultationLearning.some((l) => l.id === id);

  const save = () => {
    update((s) => ({
      ...s,
      consultationLearning: [{ ...learning, id, importedAt: new Date().toISOString() }, ...s.consultationLearning.filter((l) => l.id !== id)],
    }), { type: "consultation_learning_imported", detail: learning.title });
    // Drop the package from the address bar so it is not left in browser history as a shareable link.
    history.replaceState(null, "", window.location.pathname);
    toast.success("Saved to your CPD record.");
    navigate({ to: "/cpd" });
  };

  return (
    <div>
      <PageHeader eyebrow="Import from Consultation Scribe" title={learning.title}
        intro="Check this learning before saving it. It is stored only on this device, in your PracticeLab record.">
        <div className="flex flex-wrap gap-2">
          <Button onClick={save}>{already ? <><CheckCircle2 /> Save again (replace)</> : <><Inbox /> Save to CPD record</>}</Button>
          <Button asChild variant="outline"><Link to="/cpd">Cancel</Link></Button>
        </div>
      </PageHeader>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <Panel title="Learning from a consultation">
          <ConsultationLearningCard learning={learning} />
        </Panel>
        <div className="space-y-5">
          <Panel title="Before you save" icon={ShieldCheck} color="emerald">
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              <li>Make sure nothing could identify the patient or anyone else (names, dates, places, rare details).</li>
              <li>Edit the reflection into your own words after saving — it is a draft.</li>
              <li>Check any guidance mentioned against the current source.</li>
            </ul>
          </Panel>
          {already && <p className="text-sm text-muted-foreground">You have already imported this learning. Saving again replaces the earlier copy.</p>}
        </div>
      </div>
    </div>
  );
}
