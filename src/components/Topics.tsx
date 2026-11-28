import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronRight, FilePenLine } from "lucide-react";
import { useApp } from "@/lib/store";
import { DRAFT_BADGE, getTopic, topicVisible, type TopicId } from "@/lib/topics";
import { getSpecialty, specialtyOf, type SpecialtyId } from "@/lib/specialties";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

/** Shown on every draft item in the educator view. Learners never reach draft content. */
export function DraftBadge({ className }: { className?: string }) {
  return <span data-draft-badge className={cn("inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-navy", className)}><FilePenLine className="size-3" aria-hidden />{DRAFT_BADGE}</span>;
}

/**
 * Breadcrumb for the Cases hierarchy: Cases › Specialty › Topic (› case). The last crumb is the
 * current page. Topic pages pass `topic`; specialty pages pass `specialty`.
 */
export function CasesBreadcrumb({ topic, specialty, caseTitle }: { topic?: TopicId; specialty?: SpecialtyId; caseTitle?: string }) {
  const sp = topic ? specialtyOf(topic) : specialty ? getSpecialty(specialty) : undefined;
  const crumbs: { label: string; link?: ReactNode }[] = [{ label: "Cases", link: <Link to="/practicelab">Cases</Link> }];
  if (sp) crumbs.push({ label: sp.name, link: <Link to="/practicelab/$specialtyId" params={{ specialtyId: sp.id }}>{sp.name}</Link> });
  if (topic) crumbs.push({ label: getTopic(topic).name, link: <TopicListLink topic={topic}>{getTopic(topic).name}</TopicListLink> });
  if (caseTitle) crumbs.push({ label: caseTitle });
  return (
    <nav aria-label="Breadcrumb" className="mb-3 print:hidden">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={c.label} className="inline-flex min-w-0 items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
              {last ? <span aria-current="page" className="truncate font-semibold text-navy">{c.label}</span>
                : <span className="font-semibold text-primary hover:underline [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">{c.link}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Route-level gate for topic pages: waits for saved state (the role) before deciding. */
export function TopicGate({ topic, children }: { topic: TopicId; children: ReactNode }) {
  const { state, ready } = useApp();
  if (!ready) return <p className="py-8 text-muted-foreground">Loading…</p>;
  if (!topicVisible(topic, state.role)) return <NotAvailable />;
  return <>{children}</>;
}

/** The learner-facing message for content that is not released (draft topics and their pages). */
export function NotAvailable({ what = "topic" }: { what?: "topic" | "page" }) {
  return (
    <section>
      <h1 className="text-3xl font-bold">This {what} is not available yet</h1>
      <p className="my-4">This {what} is being prepared and reviewed. Please practise another topic for now.</p>
      <Button asChild><Link to="/practicelab">← All specialties</Link></Button>
      <p className="mt-6 text-sm text-muted-foreground">
        Reviewing this {what}?{" "}
        <Link to="/profile" hash="educator-settings" className="font-semibold text-primary underline">Switch to the educator view in Profile</Link>
        {" "}(Educator &amp; demo settings → View as Supervisor).
      </p>
    </section>
  );
}

/** Link to a case page in its topic's route. */
export function CaseLink({ topic, caseId, children, className }: { topic: TopicId; caseId: string; children: ReactNode; className?: string }) {
  return topic === "lipids"
    ? <Link to="/practicelab/lipids/$caseId" params={{ caseId }} className={className}>{children}</Link>
    : <Link to="/practicelab/hypertension/$caseId" params={{ caseId }} className={className}>{children}</Link>;
}

/** Link to a topic's "Help me decide" pathway navigator (see src/lib/navigators.ts; callers check visibility). */
export function HelpMeDecideLink({ topic, children, className }: { topic: TopicId; children: ReactNode; className?: string }) {
  return topic === "lipids"
    ? <Link to="/practicelab/lipids/help-me-decide" data-help-me-decide={topic} className={className}>{children}</Link>
    : <Link to="/practicelab/hypertension/help-me-decide" data-help-me-decide={topic} className={className}>{children}</Link>;
}

/** Link back to a topic's case list. */
export function TopicListLink({ topic, children, className }: { topic: TopicId; children: ReactNode; className?: string }) {
  return topic === "lipids" ? <Link to="/practicelab/lipids" className={className}>{children}</Link> : <Link to="/practicelab/hypertension" className={className}>{children}</Link>;
}
