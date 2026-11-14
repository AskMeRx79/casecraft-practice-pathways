# Hypertension Prescribing Academy

## What you will get

### 1. An academy inside the existing project
- Add an academy page reachable from PracticeLab and Library, organised into **Assess, Prescribe, Monitor, Escalate, Evidence and Reflect**.
- Preserve the original four cases, six MISTIME monographs, advisor ladder, missions, Skills Passport and offline functions.
- Keep the approved navy/cobalt identity, selective emerald completion cues, red clinical safety alerts and glossy clinical cards. Reuse existing patient and pharmacology imagery; add clearly fictional visuals where needed.
- Show a recommended progressive pathway with visible unlock requirements. Learners unlock later stages through safe completion; the prototype educator view can open every case. Unlocks are educational progression, not clinical authorisation.

### 2. A verified evidence library and Journal Club
- Curate all 11 requested resources and four journal discovery destinations with working external links, brief original summaries, search and filters.
- Verify destination identity and accessible source content. Distinguish full-text access, abstract-only access, subscription restrictions and any links that cannot be verified. Never label an inaccessible article as reviewed full text.
- Include publication year/version, evidence type, population, key message, applicability, limitations, verification date, reviewer status and review due date. Clinical reviewer remains **unassigned / approval pending**, not a fabricated person.
- Connect resources to relevant cases and monographs; surface them in the Evidence Drawer.
- Correct the existing NG136 version to **26 February 2026** and distinguish previously unverified prototype references from verified sources.
- Include a persistent context note: NICE NG136 is the primary UK adult pathway; pregnancy and CKD require their relevant guidance, and specialist statements or trial targets must not silently replace NICE.
- Add a saved interactive Journal Club for PATHWAY-2, SPRINT and OPTIMISE: PICO, absolute versus relative effects, harms, eligibility, case transfer, NICE comparison and a committed prescribing conclusion with pre-authored appraisal feedback.

### 3. Seventeen progressive fictional encounters
Retain cases 1–4 and add all ten requested scenarios:
5. First prescription after confirmed hypertension.
6. Hypertension under 40 and secondary-cause evaluation.
7. Uncontrolled monotherapy: adherence versus step 2.
8. ACE inhibitor initiation and renal-function change.
9. Severe clinic BP **186/124**: same-day red flags versus expedited assessment without red flags.
10. Pregnancy/planning pregnancy with an ACE inhibitor.
11. Frailty, falls and postural hypotension.
12. Resistant hypertension with CKD/diabetes.
13. Amlodipine oedema and intolerance.
14. Albuminuric CKD and hypertension.
15. A fictional national supply shortage: verify product, stock, days remaining, MSN/MST and SSP applicability; justify a licensed suitable alternative or timely verification/escalation without assuming equivalence or legal substitution authority.
16. New sustained BP at 26 weeks pregnant: investigate pre-eclampsia, maternal/fetal red flags and obstetric involvement; include a chronic-ACE-inhibitor variant and pregnancy-specific NG133 escalation.
17. Care-home dysphagia after stroke: SALT assessment, thin-liquid/aspiration risk, capacity/consent, modified-release restrictions, licensed alternatives, prescriber directions, MAR/care-plan records and postural/falls assessment.

- Each encounter starts with limited referral information and reveals history, examination, BP confirmation, medicines, allergies, pregnancy considerations, renal/electrolyte results, adherence, interactions and local-formulary status only when requested.
- Require case-specific information before committing a plan; preserve immutable information-at-decision records.
- Offer meaningful prescribe, do not prescribe, monitor and refer choices, with individual consequences, hints, evidence and competency debriefs.
- Include no-new-prescription outcomes and senior/specialist escalation for high-risk cases. Severe BP alone is not automatically an emergency, nor a routine review.

### 4. A training-only simulated prescription pad
- Add a prominent **TRAINING SIMULATION — NOT A VALID PRESCRIPTION** watermark. No legal-looking prescription export or real prescribing action.
- Capture fictional patient/indication, generic drug, strength/formulation, dose/route/frequency, quantity/duration, initiation/titration/stop/change, BP target and shared decision.
- Add reusable safety checklist, monitoring planner, counselling script, referral decision and SystmOne-style consultation documentation fields.
- Check allergies, contraindications, renal function, potassium, sodium, pregnancy, interactions and the case's other necessary findings.
- Assess **assessment, prescribing choice, dose/formulation, safety checks, monitoring, counselling, documentation and escalation separately**. Explicit case-specific criteria and critical omissions determine feedback; ticking boxes or merely entering text will not establish a safe plan.
- Safety-critical failures always block a pass, regardless of aggregate score. Explain omissions against linked evidence, allow correction and repeat attempts, and retain attempt history.
- Use exact training doses only where source-supported and case-appropriate; otherwise require current SmPC/BNF/local-policy and educator verification. Automated rubric success is not educator dose approval or independent-prescribing certification.

### ICB-aware formulary and supply coach
- Confirm/change ICB in Settings; show region, current ICB, configured status, source/version and date checked in prescribing encounters.
- Use a configurable per-ICB model with explicitly illustrative demo entries and unconfigured/unverified states. No live integration or invented real preferences.
- A pre-authored Socratic coach interrupts a non-preferred choice to request reasoning, not automatic rejection. Record structured exceptions: clinical reason, availability evidence, risk-benefit, patient discussion, monitoring and prescriber/supervisor documentation.
- Score clinically justified departures positively. Apply precedence: immediate safety, patient suitability, verified supply availability, clinical guidance, then local preference. AI explanations cannot override deterministic gates.
- New hard gates block unavailable-product continuity failures, unsuitable substitutes, ACEi/ARB in pregnancy, missed pre-eclampsia escalation, unsupported modified-release crushing, unassessed thin liquids, unlawful covert administration and omitted falls/postural assessment.
- Cache timestamped FICTIONAL TRAINING DATA supply bulletins and dated demo formulary records; real stock/formulary verification is online-only. Disputed exceptions can enter the existing local-demo mentor queue, never masquerading as real sign-off.
- Add Formulary & Supply and Administration & Frailty development domains and 3D-style maternal, medicine-supply and swallowing illustrations/placeholders.

### 5. Development, reflection and offline use
- Add a Prescriber Development Map covering all 13 requested domains, linked cases, performance and educational feedback.
- Link prescribing attempts and debriefs to Skills Passport without treating simulated advisor replies as real supervisor sign-off.
- Seed a clearly labelled completed example debrief and evidence-based scoring example, separate from the learner's own achievements.
- Add the 30-minute Applied Prescribing Challenge with the requested **3/6/5/5/4/4/3-minute** stages; time estimates only, no forced timers.
- Include academy cases, summaries, monographs, imagery, quiz/appraisal content and saved local work in downloadable packs. External journals, live AI and real human messaging remain online-only and are not claimed to be connected.

## Safety and assumptions
- This remains the existing device-local prototype, with no new backend, live clinical advice or autonomous prescribing.
- All new clinical content is an educational draft pending clinical review, even when its source URL is verified. Local ICB formulary remains an explicit placeholder.
- Independent-prescribing learners practise within their actual scope and supervision; non-prescribing learners produce recommendations, not prescriptions.
- Real mentor review/sign-off requires a verified human service not currently connected. Existing role switching and advisor replies remain clearly labelled demonstrations; mentors are asynchronous educators, not emergency services.
- Published offline reopening cannot be verified in the editor preview; preview checks will verify saved work, pack contents and absence of preview service-worker registration.

## Technical approach
- Extend the existing central IndexedDB store with per-case prescription drafts, immutable rubric attempts and Journal Club reflections; retain old saved progress.
- Separate academy clinical content and pure scoring rules into focused modules, integrated with existing cases and evidence rather than duplicating the original case bank.
- Add dedicated academy, evidence, Journal Club and challenge routes with page-specific metadata; reuse the shared case runner and design-system controls.
- Update offline pack composition and architecture documentation without changing the guarded published-only worker policy.

## Verification
- Add concrete rule tests for 17-case retention, progressive unlocks, educator access, severe BP triage, pregnancy/ACE safety, potassium/renal exclusions, timing requirements, critical-failure blocking and independent saved attempts.
- Test safe, unsafe and justified-exception paths for supply, pregnancy and dysphagia, plus the formulary coach intervention.
- Exercise a safe prescription, unsafe submission, remediation, no-prescription outcome, high-risk referral, resource filtering, Journal Club save and Passport read-back through the browser.
- Check desktop/mobile layouts, working source destinations, persistence after reload, existing tests and current error logs before completion.