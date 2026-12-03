# Weekly evidence pull

The site carries a feed of evidence updates in `src/lib/evidence-updates.ts`. A scheduled task adds to it
every Sunday evening and opens a pull request. Nothing goes live until the clinical lead says "merge it".

## Sources

| Source | How | Notes |
|---|---|---|
| PubMed | PubMed connector: `search_articles`, then `get_article_metadata` | Covers Lancet, NEJM, JAMA, BMJ, Eur Heart J, Hypertension, J Hypertens and others |
| MHRA Drug Safety Update | `https://www.gov.uk/api/search.json?filter_format=drug_safety_update&order=-public_timestamp&count=20&fields=title,link,public_timestamp,description`, then `https://www.gov.uk/api/content<link>` | Needs `www.gov.uk` allowed |
| NICE | `https://www.nice.org.uk/guidance/<id>` for every guideline in `src/lib/guidelines.ts`, and `.../chapter/Update-information` when the date has moved | Needs `www.nice.org.uk` allowed. NICE CKS is UK-only and licensed separately: do not use it |
| BNF | Not reachable (UK visitors only) | Link only; the clinical lead checks |

## Each week

1. Read the ids already in `evidenceUpdates`, so nothing is added twice.
2. Search for items from the last 14 days (the overlap catches late indexing):
   - PubMed: randomised trials, meta-analyses and guidelines on hypertension in adults in the journals above.
   - MHRA: any update naming a medicine in `src/lib/medicine-catalogue.ts`, or about blood pressure.
   - NICE: the "last updated" date of each guideline in `src/lib/guidelines.ts`, compared with its `lastUpdated`. If it has moved, read the Update information page, update `lastUpdated`, `checked` and `latestChange`, and correct any summarised recommendation that changed. List every case that cites a changed recommendation in the pull request.
3. Keep only what could change what a pharmacist prescriber does or says in a UK primary-care consultation.
   Leave out pulmonary hypertension, surgery, devices, animal work and health-system studies. Aim for 0 to 6 items; an empty week is fine.
4. Write each item in our own words: `summary` (what it found, with the main number) and `practice` (what it means at the consultation). Two sentences each at most. Never copy the abstract.
5. Tag `cases` and `drugs` using the ids in the code. Set `status: "draft"` and `added` to the pull date.
6. Do not edit any case, monograph or catalogue entry. If an item may change one, say so in the pull request.
7. Run `bun run test`, `bunx tsc --noEmit` and the build. Open one pull request titled "Evidence updates: week of <date>" listing each item, its source link and the cases it may affect. Do not merge.
8. If a source refuses the request, say which one in the pull request and carry on with the others.

## Approval

The clinical lead reads the pull request. Items stay `draft` (educator view only) until the lead asks for them to be set to `approved`.
