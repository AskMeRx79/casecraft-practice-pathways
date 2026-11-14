import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Props = ComponentProps<"section"> & { tone?: "default" | "evidence" | "decision" | "safety" | "competency" | "advisor"; achieved?: boolean };
export function GlossCard({ className, tone = "default", achieved, ...props }: Props) {
  return <section {...props} className={cn("card-surface p-5", tone === "decision" && "border-primary/50", tone === "safety" && "border-destructive/40 bg-destructive-soft", tone === "advisor" && "border-navy/25", achieved && "border-success/40", className)} />;
}
export const EvidenceCard = (props: Props) => <GlossCard {...props} tone="evidence" />;
export const DecisionCard = (props: Props) => <GlossCard {...props} tone="decision" />;
export const SafetyCard = (props: Props) => <GlossCard {...props} tone="safety" />;
export const CompetencyCard = (props: Props) => <GlossCard {...props} tone="competency" />;
export const AdvisorCard = (props: Props) => <GlossCard {...props} tone="advisor" />;