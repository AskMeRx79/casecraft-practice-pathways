# PracticeLab topic pattern

**Status:** draft for approval (clinical lead and clinical safety officer).
**Pilot topic:** Lipids.

## Purpose

PracticeLab is where clinicians come to **practise decisions** and get a **fast answer**. Reading the theory happens elsewhere: we link to NICE, CKS and the BNF rather than rewrite them.

Every topic uses the same five building blocks, so learners always know where to look.

| Block | What it is | Rule of thumb |
|---|---|---|
| **1. Quick Gem** | One-screen visual crib sheet: pathway diagram, thresholds, red flags | Readable in 2 minutes; diagram first, ≤150 words of text |
| **2. Practice cases** | Realistic scenarios: gather information → commit a decision → feedback; later cases include writing a prescription | The heart of the topic; teaching lives in the feedback |
| **3. Quick questions** | 8–12 "what would you do?" questions drawn into Lunchtime practice | One decision per question; instant feedback |
| **4. Go deeper** | Library links to the primary sources (NICE, CKS, BNF, SPC, national pathways) | Links, not copied text |
| **5. Help me decide** | Pathway navigator: the topic's pathway one question at a time, ending in a recommendation card with BNF dose chips, a "Check" line and a collapsed "Why & exceptions" with sources | One question per screen; dose chips only where the repo already states the dose, otherwise the drug with "check BNF"; **draft until clinically reviewed** |

## Writing rules

- **Practice first.** Every screen asks the learner to do something, or helps them decide.
- **Word budgets:**
  - case step ≤60 words;
  - option feedback ≤50 words;
  - a Gem section ≤25 words;
  - no paragraphs longer than three lines.
- **Plain UK clinical English:** generic drug names, UK units, and doses as they would appear on a prescription.
- **Feedback says *why*** and names the source, e.g. "NICE NG238 1.6.2". Wrong options explain the risk, not just "incorrect".
- **Fictional patients only.** Family origin comes from the history, never from the portrait.
- **Summarise guidance in our own words and link to it.** Do not copy NICE tables or figures.

## Visual style

- **Clinical diagrams** (pathways, thresholds, algorithms) are **designed vector diagrams built in the app**, never AI images. AI image tools can garble numbers, arrows and text.
- **Scenes and patient portraits:** realistic AI-generated images in the existing PracticeLab style, always tagged "AI-generated image".
- **Drug mechanisms:** the 3D-style illustrations used in the drug monographs, tagged "AI-generated illustration".
- **Real photographs** (e.g. CDC PHIL) keep their source attribution and are never tagged as AI.

## Clinical safety and governance

Each Gem, case and question records:

| Field | Meaning |
|---|---|
| `source` | Guideline and recommendation |
| `checked` | Date the guidance was last checked |
| `reviewedBy` | Clinical reviewer |
| `reviewDue` | When to re-check |

Content stays **draft** until reviewed. The draft badge shows only in the educator view, not to learners. The release gate is:

1. clinical lead review (pharmacist prescriber and CSO);
2. a second review (GP);
3. hazards logged and mitigated.

Prescribing practice uses **deterministic safety rules**: AI text never decides whether a prescription is safe. Each topic needs its own rules before its prescribing cases go live.

**Hazard log prompts per topic:**
- wrong dose or threshold in a Gem;
- an unsafe option marked as correct;
- outdated guidance;
- a missing red flag;
- a learner mistaking training content for local formulary advice.

## Structure in the app

- **Cases** is organised as cards inside cards (`src/lib/specialties.ts`): **Specialty → Topic → Lessons**. Cases shows specialty cards (Cardiovascular, Endocrinology, Renal); a specialty opens its topic cards (e.g. Cardiovascular: Hypertension, Lipids, Heart failure) with progress, Up next and the Quick Gem; a topic opens its own case list (core path plus optional comparisons). Topics without lessons show as greyed "Coming soon" cards and may link to a released Gem. URLs: `/practicelab` › `/practicelab/<specialty>` › `/practicelab/<topic>` › `/practicelab/<topic>/<case>`.
- **Help me decide** (`/practicelab/<topic>/help-me-decide`): each topic supplies a tree of questions and recommendations on the shared engine (`src/lib/navigator.ts`), registered in `src/lib/navigators.ts` next to the topic registry, and rendered by one shared component (stage map, Back / Start again, "Your answers" trail, BNF chips, Why & exceptions, official visuals). Each navigator has its **own release switch** (`{ status: "draft" }` → `{ status: "approved", on: "YYYY-MM-DD" }`): it is visible only if its topic is visible **and** (the navigator is approved **or** the viewer is in the educator view). Topic cards and topic page headers show the "Help me decide" button whenever the topic has a visible navigator. Every recommendation cites its sources; family origin is a self-reported answer, never inferred.
- **Learn** holds the Gems and the Library "Go deeper" links, filterable by topic.
- **Search** across Gems, monographs and cases (planned) answers "I need a quick answer".
- The **Flexylen clinical portal** stays live as the **content bank**. Content is drawn from it, rewritten to these rules, reviewed, and then added to PracticeLab.

## Pilot: Lipids

**Source material:** the portal's Hyperlipidaemia module (content bank), NICE NG238, the NHS England lipid management summary, NICE CG71 (FH), the BNF and the relevant NICE technology appraisals (ezetimibe, inclisiran, bempedoic acid).

**Quick Gem: "Lipids on one screen"**
1. **Assess:** QRISK3, and when not to use it (T1DM, CKD, FH, age ≥85); a full lipid profile with non-HDL; secondary causes (TSH, HbA1c, LFT, U&E, ACR, alcohol).
2. **Primary prevention:** QRISK3 ≥10% → atorvastatin 20 mg; shared decision-making below 10%.
   - **Lifestyle** (draft card behind `LIPID_LIFESTYLE_RELEASE` in `src/lib/lipid-lifestyle.ts`): stop smoking, cardioprotective diet, 150 min/week activity + strength twice a week, alcohol ≤14 units/week, weight; patient resources (NHS, HEART UK). The same wording feeds the navigator's primary-prevention lifestyle line.
3. **Secondary prevention:** atorvastatin 80 mg, or lower if interactions or CKD.
4. **Check at 2–3 months:** non-HDL reduction >40%, ALT; the national pathway targets for secondary prevention.
5. **Next steps:** adherence and dose → ezetimibe → specialist and NICE TA options.
6. **Red flags:** suspected FH (TC >7.5 with family history; refer TC >9.0 or non-HDL >7.5); TG >20 → urgent review.

**Practice cases** (5 core and 2 optional comparisons):

| # | Case | Main decisions | Prescription |
|---|---|---|---|
| 1 | Health check, QRISK3 12% | Interpret risk, shared decision, start statin | Atorvastatin 20 mg |
| 2 | Three months on: non-HDL down 25% | Adherence first, then titrate | Dose change |
| 3 | Post-MI review | Secondary prevention intensity, interactions (e.g. clarithromycin) | Atorvastatin 80 mg |
| 4 | "My legs ache on statins" | Statin-associated muscle symptoms assessment, CK thresholds, rechallenge or alternative | Alternative or reduced dose |
| 5 | Not at target on maximum tolerated statin | Add ezetimibe; when to consider specialist options | Ezetimibe 10 mg |
| Optional | TC 9.4 with father's MI at 48 | FH recognition, referral, cascade testing | — |
| Optional | Same QRISK3, different contexts (T2DM, CKD 3, age 86) | When QRISK3 doesn't apply | — |

**Help me decide:** `/practicelab/lipids/help-me-decide` (draft, `LIPIDS_NAVIGATOR_RELEASE`). Hypertension follows the same pattern at `/practicelab/hypertension/help-me-decide` (NICE NG136, NG203 for CKD targets; draft, `HYPERTENSION_NAVIGATOR_RELEASE`).

**Quick questions:** 10, covering thresholds, monitoring timings, CK and ALT actions, interactions, and pregnancy and contraception counselling.

**Prescribing safety rules to build:**
- statin intensity versus indication;
- interaction checks: macrolides, and amlodipine with simvastatin;
- monitoring set (lipids and ALT at baseline, 2–3 months and 12 months);
- CK action thresholds;
- pregnancy check.

**Done when:**
- the Gem, cases, questions and links are written to these rules;
- the safety rules are tested;
- both clinical reviews are signed off;
- hazards are logged;
- the topic shows in the picker with its own progress;
- its Help me decide navigator is reviewed and its release switch approved.
