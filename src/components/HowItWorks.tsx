import { Link } from "@tanstack/react-router";
import { UkGuidanceNote } from "./kit";
import { ArrowRight, CircleHelp } from "lucide-react";
import { useApp } from "@/lib/store";
import { coreCases, caseUnlocked } from "@/lib/case-list";
import { Button } from "./ui/button";
import { GlossCard } from "./GlossCard";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";

/** Number of pathway cases open before any are completed, from the same rule the case page enforces. */
export const openAtStartCount = coreCases.filter((c) => caseUnlocked(c.id, new Set(), false)).length;
export const firstCase = coreCases[0]!;

const steps = [
  { title: "Start with case 1", body: "Gather information with Ask, Examine, Medicines and Results before you decide." },
  { title: "Commit each decision", body: "You get feedback on every choice. Later cases include writing a safe prescription." },
  { title: "Reflect and record", body: "Your progress, Skills Passport and CPD record update as you go." },
];

/** Shared "how it works" content, used by the Home welcome panel and the case page dialog. */
export function HowItWorksSteps() {
  return (
    <div className="space-y-3">
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground" aria-hidden>{i + 1}</span>
            <div><p className="font-bold text-navy">{s.title}</p><p className="text-sm text-muted-foreground">{s.body}</p></div>
          </li>
        ))}
      </ol>
      <p className="text-sm text-navy">
        Each case follows six stages: Assess · Prescribe · Monitor · Escalate · Evidence · Reflect. Cases 1–{openAtStartCount} are open; later ones unlock as you complete earlier ones safely.
      </p>
    </div>
  );
}

/** Inline first-visit welcome on Home (not a modal). Shown until the learner dismisses it. */
export function WelcomeIntro() {
  const { state, ready, update } = useApp();
  // Wait for saved state so existing learners never see it flash before it is hidden.
  if (!ready || state.settings.introDismissed) return null;
  const dismiss = () => update((s) => ({ ...s, settings: { ...s.settings, introDismissed: true } }));
  return (
    <GlossCard className="fade-up">
      <section aria-labelledby="welcome-intro-title">
        <h2 id="welcome-intro-title" className="text-xl font-extrabold">How PracticeLab works</h2>
        <div className="mt-3"><HowItWorksSteps /></div>
        <UkGuidanceNote className="mt-3" />
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild><Link to="/practicelab/hypertension/$caseId" params={{ caseId: firstCase.id }} onClick={dismiss}>Start case 1<ArrowRight /></Link></Button>
          <Button variant="outline" onClick={dismiss}>Got it</Button>
        </div>
      </section>
    </GlossCard>
  );
}

/** Small "How cases work" button for the case page, opening the same steps in a dialog. */
export function HowCasesWorkButton() {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="ghost" size="sm" className="px-2"><CircleHelp />How cases work</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>How cases work</DialogTitle>
          <DialogDescription>A quick reminder of the steps in every PracticeLab case.</DialogDescription>
        </DialogHeader>
        <HowItWorksSteps />
      </DialogContent>
    </Dialog>
  );
}
