import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ShieldAlert, BookMarked, FileText, HardDriveDownload, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EvidenceSource, ReviewStatus } from "@/lib/data";
import { GlossCard, type GlossColor } from "./GlossCard";

export function Pictogram({ icon: Icon, tone = "primary", className }: { icon: LucideIcon; tone?: "primary" | "alert" | "gold" | "emerald" | "purple"; className?: string }) {
  return (
    <span className={cn("pictogram", tone === "alert" && "bg-destructive text-destructive-foreground shadow-none", tone === "gold" && "bg-education text-navy", tone === "emerald" && "bg-success text-success-foreground", tone === "purple" && "bg-reflection text-reflection-foreground", className)} aria-hidden>
      <Icon className="size-5" />
    </span>
  );
}

export function Panel({ children, className, title, icon, action, color }: { children: ReactNode; className?: string; title?: string; icon?: LucideIcon; action?: ReactNode; color?: GlossColor }) {
  const tint = color ?? (title?.match(/CPD|Passport|Advisor|reflection/i) ? "purple" : title?.match(/Audit/i) ? "red" : title?.match(/mission|consultation/i) ? "emerald" : title?.match(/Evidence|learn/i) ? "gold" : undefined);
  return (
    <GlossCard color={tint} className={cn("fade-up", className)}>
      {title && (
        <header className="mb-4 flex items-center gap-3">
          {icon && <Pictogram icon={icon} tone={tint === "red" ? "alert" : tint === "blue" ? "primary" : tint ?? "primary"} />}
          <h2 className="flex-1 text-lg font-extrabold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </GlossCard>
  );
}

export function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 fade-up">
      <div className="max-w-2xl">
        {eyebrow && <p className="section-bar">{eyebrow}</p>}
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function Bar({ value, tone = "primary", label }: { value: number; tone?: "primary" | "muted" | "success"; label?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={cn("h-full rounded-full transition-all duration-700", tone === "success" ? "bg-success" : tone === "primary" ? "bg-primary" : "bg-navy-muted")} style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

export function Chip({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "primary" | "alert" | "warn" | "ok" | "navy" }) {
  const tones = {
    default: "bg-muted text-muted-foreground",
    primary: "bg-primary-soft text-primary",
    alert: "bg-destructive-soft text-destructive",
    warn: "bg-warning-soft text-navy",
    ok: "bg-success-soft text-success-strong ring-1 ring-success/20",
    navy: "bg-navy text-navy-foreground",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function StatusChip({ status }: { status: ReviewStatus }) {
  if (status === "current") return <Chip tone="primary">Current</Chip>;
  if (status === "review_due") return <Chip tone="warn">Review due</Chip>;
  return <Chip>Archived</Chip>;
}

export function KindChip({ source }: { source: EvidenceSource }) {
  if (source.kind === "local") return <Chip tone="primary"><BookMarked className="size-3" /> Local quick reference</Chip>;
  if (source.kind === "journal") return <Chip tone="navy"><FileText className="size-3" /> Journal evidence</Chip>;
  return <Chip tone="default"><Globe className="size-3" /> Current source</Chip>;
}

export function OfflineChip({ available }: { available: boolean }) {
  return available ? <Chip tone="primary"><HardDriveDownload className="size-3" /> Offline</Chip> : <Chip>Online only</Chip>;
}

export function SafetyNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-xs text-muted-foreground", className)}>
      <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-destructive" />
      Educational support, not a substitute for clinical judgement. Fictional cases only — no autonomous prescribing.
    </p>
  );
}

/** Tells a reader from another country which guidance the answers follow. Shown on the home page and every case. */
export const UK_GUIDANCE_NOTE = "Based on UK guidance (NICE). Thresholds, units and medicines differ in other countries.";
export function UkGuidanceNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-xs text-muted-foreground", className)} data-uk-guidance>
      <Globe className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
      {UK_GUIDANCE_NOTE}
    </p>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="card-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold text-navy">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function fmtDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
