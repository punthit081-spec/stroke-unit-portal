# Specialist Stroke Atlas V2 — Independent self-review and quality gate

Review date: 2026-11-04. Target: isolated `feature/specialist-stroke-atlas-v2`; **not production**.

## Decision

**Previous version REJECTED.** Successful CI/build and high triangle count did not establish an acceptable specialist learning experience. The initial screenshot `specialist-atlas-browser-smoke.png` was reviewed visually after it had already been shown to the user; that sequence was wrong.

## Defects confirmed from the previous screenshot and source

| Severity | Evidence | Why this fails for teaching | Remediation |
| --- | --- | --- | --- |
| P0 | Selecting thalamus made every other visible mesh 33% opacity | the brain resembled translucent overlapping tissue; anatomical boundaries were confusing | Selection now highlights one mesh without fading other visible tissue |
| P0 | Massive structure list displayed as main lesson | exposed geometry and polygon metadata instead of the educational path | four guided location/function/clinical-correlation cards with reference links; remaining structures now searchable in collapsed disclosure |
| P1 | Surface, deep and vessel contexts were mixed | no controlled progression from cortex to deep nuclei | explicit Surface, Deep and Isolate modes with predictable visibility |
| P1 | Technical controls occupied most lesson UI | overloads novices and hides the object to learn | advanced clipping/layer tools collapsed; camera and laterality controls simplified |
| P1 | Wrong delivery criterion: CI pass == learning ready | clinical meaning and visual quality untested | screenshot-based browser QA added (desktop surface, thalamus focus, mobile layout) |
| P0 | Existing hand-drawn vascular paths are schematic | cannot be advertised as specialist-grade angiographic anatomy | no overlay/registration on HRA model; old vascular schematic remains explicitly separate |

## Corrected preview — engineering acceptance checklist

- [x] Atlas GLB SHA and binary geometry verified; 283 mesh IDs, no invalid indices/NaN vertices.
- [x] Source attribution CC BY 4.0 retained and displayed.
- [x] Default surface mode uses opaque, readable anatomical tissue material.
- [x] Deep mode hides cortex by default; optional 12% ghost context clearly labeled.
- [x] Four pedagogical entry points map to actual source mesh IDs; no guessed coordinates.
- [x] Medical statements link to NCBI educational sources; all are unreviewed instructional drafts.
- [x] Model and lesson changes are isolated from the ward login, order, and clinical database systems.
- [x] Independently reviewed detailed cortical surface and HRA deep-anatomy desktop screenshots, plus 390px mobile layout (2026-11-04, browser QA run 41805387435). A previously blank 3D viewport was discovered and fixed; the automated test now rejects canvases without visible tissue pixels.
- [x] Added 142-mesh detailed Gyri/Sulci surface (229,540 triangles) under CC BY-SA 4.0 with attribution. It is distinct from the independent HRA deep-anatomy model and never overlaid.
- [x] A dedicated isolate/restore control lets learners examine a source mesh when its 3D highlight is visually occluded.
- [ ] Achieve photorealistic tissue textures from a correctly licensed high-fidelity specimen or scan; current model is anatomically illustrated PBR, not a specimen photograph.
- [ ] Validate clinical orientation and anatomical-label correctness with neuroanatomy / stroke specialists.
- [ ] Measure frame rate on the actual target desktop and mobile hardware.
- [ ] Obtain validated cerebral arterial geometry and anatomical registration before advertising a specialist vascular atlas.
- [ ] Obtain expert review of vascular territory/case correlation and medical references.
- [ ] Test accessibility, keyboard access and more browser/device combinations.

## Quality gate

The preview can be shared internally as **anatomy study prototype**, but is **NOT ready to replace the production learning module** or to be sold / marketed as a specialist medical atlas. No diagnosis, patient-specific decisions or procedural planning are supported.

## Evidence

- GitHub Actions runs on the preview branch build and test a static export and WebGL interactions.
- A package uploaded as `stroke-specialist-atlas-local-preview` serves as a local-only browser preview, not a Render production deploy.
- Screenshots generated under `stroke-learning/.atlas-browser-qa/reports/` are saved as GitHub Actions artifacts (quality review must consider both default and selected states).
- All 283 anatomical records have `review_status=pending` in `docs/specialist-atlas-medical-review.csv`.
