// Lipids lifestyle advice (DRAFT — pending clinical review): one source for the Lipids Gem "Lifestyle" card
// and the lifestyle line in the Lipids "Help me decide" primary-prevention recommendations. Summarised in
// our own words from NICE NG238 (lifestyle recommendations) and the UK Chief Medical Officers' physical
// activity guidelines, which are linked, not copied. Every figure below is flagged for clinical verification.
import { releaseGovernance, type Governance, type ReleaseSwitch } from "./topics";

/**
 * RELEASE SWITCH for the lipid lifestyle content (the Gem "Lifestyle" card and the navigator lifestyle line).
 * While `{ status: "draft" }`, learners never see it and the educator view shows it with the draft badge,
 * even inside the released Lipids Gem. After clinical verification, change this ONE value to
 * `{ status: "approved", on: "YYYY-MM-DD" }` (the sign-off date).
 */
export const LIPID_LIFESTYLE_RELEASE = { status: "approved", on: "2026-11-28" } as ReleaseSwitch;

export const LIPID_LIFESTYLE_SOURCE = "NICE NG238 (lifestyle recommendations); UK Chief Medical Officers' physical activity guidelines";

/** Governance following the release switch above (or an explicit one, for tests). */
export const lipidLifestyleGovernance = (release: ReleaseSwitch = LIPID_LIFESTYLE_RELEASE): Governance =>
  releaseGovernance(LIPID_LIFESTYLE_SOURCE, release);

/** Each point: the Gem skim bullet, and the short phrase reused in the navigator lifestyle line. */
export const lifestylePoints: { id: string; gem: string; short: string }[] = [
  { id: "smoking", gem: "**Stop smoking**: offer support/referral", short: "**stop smoking**" },
  { id: "diet", gem: "**Cardioprotective diet**: swap saturated for unsaturated fats", short: "**cardioprotective diet**" },
  { id: "activity", gem: "**150 min/week** activity + strength **2×/week**", short: "**150 min/week** activity" },
  { id: "alcohol", gem: "**Alcohol ≤14 units/week**; support **weight loss**", short: "**alcohol ≤14 units/week**" },
];

/** Collapsed "Why & exceptions" detail on the Gem card. */
export const lifestyleDetail: string[] = [
  "**Fat swaps**: olive or rapeseed oil and spreads in place of butter, lard and other saturated fats",
  "Plenty of **fruit, vegetables and wholegrains**; **fish twice a week**, including **one oily** portion",
  "Spread any alcohol over **3 or more days**",
  "Do **not routinely recommend** plant **stanols or sterols** to prevent CVD",
  "**Lifestyle advice for everyone**, alongside any statin, not instead of one when a statin is indicated",
  "Give **patient-friendly resources** (links below)",
];

/** Patient-facing resources (link only). Destinations not re-fetched in this build: confirm before release. */
export const lifestyleLinks = [
  { label: "NHS: High cholesterol", url: "https://www.nhs.uk/conditions/high-cholesterol/" },
  { label: "HEART UK (cholesterol charity)", url: "https://www.heartuk.org.uk/" },
  { label: "UK CMOs' physical activity guidelines", url: "https://www.gov.uk/government/publications/physical-activity-guidelines-uk-chief-medical-officers-report" },
];

export const lifestyleSourceLine = "Based on NICE NG238 (lifestyle) and the UK Chief Medical Officers' physical activity guidelines · checked 28 Nov 2026";

/** The navigator line, built from the same points as the Gem card. */
export const LIPID_LIFESTYLE_LINE = `**Lifestyle for everyone**: ${lifestylePoints.map((p) => p.short).join(", ")}`;

/** Lifestyle line as carried by a navigator recommendation (gated by the same release switch). */
export const lipidLifestyleLine = (release: ReleaseSwitch = LIPID_LIFESTYLE_RELEASE) => ({
  text: LIPID_LIFESTYLE_LINE, source: "NICE NG238 (lifestyle)", governance: lipidLifestyleGovernance(release),
});
