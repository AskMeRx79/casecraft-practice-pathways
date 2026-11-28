import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FilePenLine } from "lucide-react";
import { useApp } from "@/lib/store";
import { DRAFT_BADGE, isDraftTopic, topicVisible, visibleTopics, type TopicId } from "@/lib/topics";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/** Shown on every draft item in the educator view. Learners never reach draft content. */
export function DraftBadge({ className }: { className?: string }) {
  return <span data-draft-badge className={cn("inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-navy", className)}><FilePenLine className="size-3" aria-hidden />{DRAFT_BADGE}</span>;
}

/** Topic picker on the Cases page. Hidden when only one topic is visible (the default learner view). */
export function TopicPicker({ current }: { current: TopicId }) {
  const { state } = useApp();
  const shown = visibleTopics(state.role);
  if (shown.length < 2) return null;
  return (
    <nav aria-label="Case topics" className="mb-4 flex flex-wrap items-center gap-2">
      {shown.map((t) => {
        const active = t.id === current;
        const cls = cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:min-h-9",
          active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted");
        const body = <>{t.name}{isDraftTopic(t.id) && <span className={cn("rounded-full px-1.5 text-[11px]", active ? "bg-primary-foreground/20" : "bg-warning-soft text-navy")}>Draft</span>}</>;
        return t.listPath === "/practicelab"
          ? <Link key={t.id} to="/practicelab" aria-current={active ? "page" : undefined} className={cls}>{body}</Link>
          : <Link key={t.id} to="/practicelab/lipids" aria-current={active ? "page" : undefined} className={cls}>{body}</Link>;
      })}
    </nav>
  );
}

/** Route-level gate for topic pages: waits for saved state (the role) before deciding. */
export function TopicGate({ topic, children }: { topic: TopicId; children: ReactNode }) {
  const { state, ready } = useApp();
  if (!ready) return <p className="py-8 text-muted-foreground">Loading…</p>;
  if (!topicVisible(topic, state.role)) return (
    <section>
      <h1 className="text-3xl font-bold">This topic is not available yet</h1>
      <p className="my-4">This topic is being prepared and reviewed. Please practise another topic for now.</p>
      <Button asChild><Link to="/practicelab">← All cases</Link></Button>
    </section>
  );
  return <>{children}</>;
}

/** Link to a case page in its topic's route. */
export function CaseLink({ topic, caseId, children, className }: { topic: TopicId; caseId: string; children: ReactNode; className?: string }) {
  return topic === "lipids"
    ? <Link to="/practicelab/lipids/$caseId" params={{ caseId }} className={className}>{children}</Link>
    : <Link to="/practicelab/hypertension/$caseId" params={{ caseId }} className={className}>{children}</Link>;
}

/** Link back to a topic's case list. */
export function TopicListLink({ topic, children, className }: { topic: TopicId; children: ReactNode; className?: string }) {
  return topic === "lipids" ? <Link to="/practicelab/lipids" className={className}>{children}</Link> : <Link to="/practicelab" className={className}>{children}</Link>;
}
