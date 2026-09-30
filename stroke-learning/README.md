# Stroke Unit Interactive Learning Platform

Premium Thai-first educational MVP for stroke localization, vascular territory learning, ischemia progression simulation, NIHSS reasoning, fictional case practice, and Stroke Unit nursing review.

## Medical Safety Boundary

This application is for education only. It is not a diagnostic tool, treatment protocol, NIHSS certification replacement, or patient-specific clinical decision system.

Use local hospital stroke protocol, responsible physician judgment, and stroke-team escalation for real patients. All cases are fictional and contain no PHI.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

On Windows PowerShell systems where script execution blocks `npm`, use:

```bash
npm.cmd install
npm.cmd run dev
```

## Verification

```bash
npm run lint
npm run test
npx tsc --noEmit
npm run build
npm audit --omit=dev
```

## Project Structure

```text
app/                 Next.js App Router pages
components/          Reusable layout, brain, card, and simulation components
data/                Reviewable medical education content
data/directusSeed.ts Directus-shaped local seed records for future CMS migration
lib/content/         Content adapter, review filters, and CMS-to-UI mappers
types/               Shared TypeScript models
stores/              Lightweight Zustand simulation state
lib/                 Small utilities
```

## Future Directus Integration

The UI does not read the raw medical seed files directly. Pages now read through `lib/content/contentAdapter.ts`, which currently uses local Directus-shaped seed records from `data/directusSeed.ts`.

Future migration path:

1. Create Directus collections named:
   - `stroke_territories`
   - `nihss_items`
   - `nursing_topics`
   - `case_scenarios`
   - `ischemia_simulations`
   - `medical_references`
   - `review_logs`
2. Add the shared review fields defined in `types/content.ts`:
   - `id`
   - `module`
   - `title_th`
   - `title_en`
   - `summary_th`
   - `summary_en`
   - `key_findings_th`
   - `nursing_concerns_th`
   - `localization_pearls_th`
   - `caution_notes_th`
   - `review_status`
   - `references_needed`
   - `reviewer_note`
   - `last_reviewed_at`
   - `reviewed_by`
   - `is_published`
   - `sort_order`
3. Add collection-specific fields that are also typed in `types/content.ts`.
4. Seed Directus from `data/directusSeed.ts` or a later export script.
5. Replace `localContentAdapter` with a Directus-backed adapter that returns the same UI-facing types.

The public website filters content through `isReviewedAndPublished()`, so only records with `is_published: true` and `review_status` of `reviewed` or `expert_reviewed` render.

## Expert Review Priority

Stroke expert validation should focus on:

- Vascular territory summaries and localization pearls in `data/strokeKnowledge.ts`
- Reperfusion and treatment-eligibility wording in `data/cases.ts`
- NIHSS scoring caveats and localization notes in `data/nihss.ts`
- Nursing protocol-dependent topics in `data/nursing.ts`
- Ischemia progression simulation wording and visual assumptions

## Deployment Notes

The MVP has no required environment variables, database, auth service, or background worker.

The current configuration uses `output: "export"`. Build and publish the contents of `out/` to a static host (or configure Nginx to serve that directory):

```bash
npm ci
npm run build
```

`npm run start` invokes `next start` and does not serve this static export configuration. For local interactive development, use `npm run dev`. See `DEPLOYMENT.md` for static hosting instructions.

## Learning progress

The home page offers five modules with a resume link. Each module has a self-reported completion button at the bottom. Progress is stored only in this browser under `stroke-learning-progress-v1`; it is not an assessment result and does not sync between devices. The home page includes a confirmed reset. If browser storage is blocked or full, learning remains available and the UI reports that progress cannot be saved. Corrupt or unknown-version data falls back to empty progress.

Content-review status changes use a separate storage key and do not publish or clinically approve the source content. If saving fails, the dashboard keeps changes in memory and offers JSON export.

## Reference Anchors For Review

- CDC stroke warning signs and emergency-response framing: https://www.cdc.gov/stroke/signs-symptoms/
- AHA/ASA 2026 acute ischemic stroke guideline summary: https://professional.heart.org/en/science-news/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-stroke/top-things-to-know
- AHA acute ischemic stroke nursing care statement: https://www.heart.org/-/media/Files/Professional/Quality-improvement/Stroke-Month-2021/Nursing-Guides/Nursing-Care-of-the-Patient-With-Acute-Ischemic-StrokeMArch-2021.pdf
- NINDS NIH Stroke Scale overview: https://www.ninds.nih.gov/health-information/stroke/assess-and-treat/nih-stroke-scale
