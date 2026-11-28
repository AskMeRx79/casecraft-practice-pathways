import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { sectionFor, sectionPageFor, sections } from "@/lib/sections";

// Route-dependent: AppShell renders these only after hydration (see the comment there), and
// remounts them then, so the prerendered "/" shell never leaves a stale aria-current behind.

/** Desktop top-level menu: the five sections, styled as the existing navy-band pills. */
export function TopNav({ path }: { path: string }) {
  const current = sectionFor(path);
  return (
    <nav className="-mx-1 mt-3 hidden gap-1 pb-1 md:flex" aria-label="Main">
      {sections.map((s) => {
        const active = current?.id === s.id;
        return (
          <Link key={s.id} to={s.to} activeOptions={{ exact: true }} data-active={active} aria-current={active ? "page" : undefined}
            className={cn("brand-nav", s.accent && `nav-${s.accent}`, "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-foreground", active ? "shadow" : "text-navy-muted hover:bg-navy-foreground/10 hover:text-navy-foreground")}>
            <s.icon className="size-4" aria-hidden /> {s.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Phone tab bar: the same five sections, fixed to the bottom of the screen. */
export function BottomNav({ path }: { path: string }) {
  const current = sectionFor(path);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-foreground/10 bg-navy-deep text-navy-foreground md:hidden print:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {sections.map((s) => {
          const active = current?.id === s.id;
          return (
            <li key={s.id}>
              <Link to={s.to} activeOptions={{ exact: true }} data-active={active} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-semibold leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-foreground", active ? "text-navy-foreground" : "text-navy-muted")}>
                <span className={cn("brand-nav flex items-center justify-center rounded-full px-3 py-1", s.accent && `nav-${s.accent}`)} data-active={active}><s.icon className="size-5" aria-hidden /></span>
                {s.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Compact sub-navigation for sections that group several pages (Learn, My progress). */
export function SectionNav({ path }: { path: string }) {
  const section = sectionFor(path);
  if (!section || section.pages.length === 0) return null;
  const currentPage = sectionPageFor(path);
  return (
    <nav aria-label={`${section.label} pages`} className="mb-5 -mx-1 flex flex-wrap gap-1.5 px-1 print:hidden">
      {section.pages.map((p) => {
        const active = currentPage?.to === p.to;
        return (
          <Link key={p.to} to={p.to} activeOptions={{ exact: true }} data-active={active} aria-current={active ? "page" : undefined}
            className={cn("brand-nav", section.accent && `nav-${section.accent}`, "flex min-h-9 items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", active ? "shadow" : "text-navy hover:bg-muted")}>
            <p.icon className="size-4" aria-hidden /> {p.label}
          </Link>
        );
      })}
    </nav>
  );
}
