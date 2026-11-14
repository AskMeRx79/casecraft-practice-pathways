# Flexylen hypertension pathway

## What will change
- Retain navy/cobalt clinical identity; introduce emerald only for safe outcomes and achievement.
- Add reusable laminated-gloss cards with consistent highlights, borders and restrained depth across the app.
- Replace the single hypertension case screen with an ordered four-case pathway: Foundation, Intermediate, Advanced and Complex, each 10–15 minutes.
- Add separate interactive consultations with six information categories, committed decisions, consequences, case-specific hints, evidence, advisor escalation and competency debriefs.
- Include an inspectable home BP diary, symptomatic standing BP, and a complex case requiring adherence, OTC medicine and renal/electrolyte investigation before fourth-drug consideration.
- Keep case progress, notes and decision-time information records separate, saved on this device. Feed all cases into the skills passport and workplace missions.
- Provide per-case offline downloads with bundled explanations and images.

## Assumptions and limitations
- Cases and images are fictional educational examples, not clinical guidance; clinical review is required before wider use.
- Preserve the existing no-backend prototype: coach/consultant explanations are pre-authored, and human messages remain a local demo. No live AI service will be connected in this change; live AI must remain online-only when added.
- Existing assessment and CPD screens remain available after each case; their original assessment is not expanded in this change.

## Technical approach
- Keep seeded cases in the central data module and persistence in the existing IndexedDB store.
- Use a shared case runner and a distinct case route beneath the hypertension pathway.
- Introduce semantic gloss/success tokens and six reusable card variants.
- Cache case assets for offline access; test complexity order, exact scenario facts, independent progress and complex-case decision prerequisites.
- Verify all four consultation flows and desktop/mobile presentation.