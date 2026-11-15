import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type GlossColor = "blue" | "gold" | "emerald" | "purple" | "red";
type Props = ComponentProps<"section"> & { tone?: "default" | "evidence" | "decision" | "safety" | "competency" | "advisor"; color?: GlossColor; achieved?: boolean };
export function GlossCard({ className, tone = "default", color, achieved, children, ...props }: Props) {
  const tint = achieved ? "emerald" : color ?? ({ evidence: "gold", decision: "blue", safety: "red", competency: "purple", advisor: "purple" } as Partial<Record<string, GlossColor>>)[tone];
  return <section {...props} data-gloss-tone={tint ?? "neutral"} className={cn("card-surface p-5", tint && `gloss-${tint}`, className)}>{children}</section>;
}
export const EvidenceCard = (props: Props) => <GlossCard {...props} tone="evidence" />;
export const DecisionCard = (props: Props) => <GlossCard {...props} tone="decision" />;
export const SafetyCard = (props: Props) => <GlossCard {...props} tone="safety" />;
export const CompetencyCard = (props: Props) => <GlossCard {...props} tone="competency" />;
export const AdvisorCard = (props: Props) => <GlossCard {...props} tone="advisor" />;