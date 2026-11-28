// Single source of truth for the app's menu: the five top-level sections, the pages each one
// groups, and which section any route belongs to. Used by the top/bottom nav highlight and the
// in-page section sub-navigation, so the two can never disagree.
import { Award, FileCheck2, FlaskConical, GraduationCap, Home, Library, MessagesSquare, Pill, Settings, Target, type LucideIcon } from "lucide-react";

export type SectionId = "home" | "cases" | "learn" | "progress" | "profile";

export interface SectionPage { to: string; label: string; icon: LucideIcon }

export interface Section {
  id: SectionId;
  label: string;
  /** Short label for the phone tab bar. */
  short: string;
  /** Where the top-level item links to. */
  to: string;
  icon: LucideIcon;
  /** Existing nav pill colour (see .nav-* in styles.css). */
  accent?: "gold" | "purple" | "emerald";
  /** Pages shown in the section sub-navigation (empty: no sub-navigation). */
  pages: SectionPage[];
  /** Other route prefixes that belong to this section without their own sub-nav tab. */
  also: string[];
}

export const sections: Section[] = [
  { id: "home", label: "Home", short: "Home", to: "/", icon: Home, pages: [], also: [] },
  {
    id: "cases", label: "Cases", short: "Cases", to: "/practicelab", icon: FlaskConical, pages: [],
    // The Applied Prescribing Challenge is a guided case encounter, and the assessment checks case learning.
    also: ["/practicelab", "/academy/challenge", "/assessment"],
  },
  {
    id: "learn", label: "Learn", short: "Learn", to: "/learn", icon: GraduationCap, accent: "gold",
    pages: [
      { to: "/learn", label: "Learn", icon: GraduationCap },
      { to: "/library", label: "Library", icon: Library },
      { to: "/monographs", label: "Drug Monographs", icon: Pill },
      { to: "/advisor", label: "Advisor", icon: MessagesSquare },
    ],
    also: ["/gems", "/academy/evidence", "/academy/journal-club"],
  },
  {
    id: "progress", label: "My progress", short: "Progress", to: "/passport", icon: Award, accent: "purple",
    pages: [
      { to: "/passport", label: "Skills Passport", icon: Award },
      { to: "/cpd", label: "CPD Record", icon: FileCheck2 },
      { to: "/missions", label: "Missions", icon: Target },
    ],
    also: ["/import"],
  },
  // Educator-only design pilots are reached from Profile → Educator & demo settings.
  { id: "profile", label: "Profile", short: "Profile", to: "/profile", icon: Settings, pages: [], also: ["/pilots"] },
];

const normalise = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** True when `path` is `prefix` itself or a page below it ("/monographs" matches "/monographs/ramipril"). */
export function pathMatches(path: string, prefix: string) {
  const p = normalise(path);
  return prefix === "/" ? p === "/" : p === prefix || p.startsWith(`${prefix}/`);
}

/** The top-level section a route belongs to, or undefined for an unknown route. */
export function sectionFor(path: string): Section | undefined {
  if (!path) return undefined;
  if (pathMatches(path, "/")) return sections[0];
  return sections.find((s) => s.id !== "home" && [s.to, ...s.pages.map((p) => p.to), ...s.also].some((pre) => pathMatches(path, pre)));
}

/** The sub-navigation tab for a route within its section, if it has one. */
export function sectionPageFor(path: string): SectionPage | undefined {
  return sectionFor(path)?.pages.find((p) => pathMatches(path, p.to));
}
