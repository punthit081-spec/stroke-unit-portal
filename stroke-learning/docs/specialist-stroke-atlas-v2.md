# Specialist Stroke Atlas V2 — Engineering Handoff (Research Preview)

Status: **implemented as isolated preview; clinical review pending**. Production unchanged; do not merge to `main` without a review.

## Current implementation

- New protected static-export lesson route: `/learning/atlas/` when hosted by the existing Express portal.
- `components/brain/SpecialistAtlas3D.tsx`: glTF 2.0 WebGL viewer (React Three Fiber), Mesh selection, ontology/name search, configurable anatomy layers, laterality, opacity/isolation, rotation, basic coordinate-plane clipping, and reset.
- `public/models/specialist-v2/allen-human-brain-v1.4.glb`: HRA Brain Male v1.4 (Allen Human Reference Atlas derived). Original copied unchanged.
- `public/models/specialist-v2/manifest.json`: reproducible 283-structure inventory, SHA-256, source and licence metadata.
- The original BrainFacts viewer and `/territories/` remain fully available. The new route deliberately does **not** replace production or overlay manually authored cerebral arteries on a new anatomical reference.
- Next.js exports to `/learning/atlas/`; this page stays behind the existing ward login via the parent Express `requireAuth` middleware.
- Navigation contains a preview entry and the Territory page links to it.

## Counts measured from source GLB

Source: 283 named meshes, 656,268 triangles, 11,982,812 bytes, 2 materials. No raster textures embedded. SHA-256 is captured and verified in the manifest. Old `brain_anatomy.glb` was 13 meshes / 16,042 triangles. More triangles **do not** prove anatomical accuracy.

## Explicit constraints

- Do not infer anatomical L/R from WebGL screen X direction. The source nodes have `_L` / `_R` and viewer filter uses those IDs. Orientation labels and coordinate axes require visual validation.
- The viewer clips by GLB coordinate planes; it does not claim to show true CT/MRI axial/coronal/sagittal reconstructed images.
- Region groups are generated heuristically from mesh names: **editorial grouping only**, not source parcellation taxonomy. Expert review can override group classification.
- GLB is a mirrored reference template, not from a patient.
- `brain_vascular.glb` in the legacy module is *tissue territory mapping*, not artery surfaces. `CerebralArteries.tsx` remains a teaching schematic. It is intentionally not registered onto the Allen atlas.
- Avoid automatically manufacturing vascular accuracy or clinical localisation text; require curated, referenced, clinician-reviewed mappings.
- For use in any commercial product, retain all CC BY 4.0 source credits and modification notices.

## Reproduction

1. Run `python stroke-learning/scripts/build-specialist-manifest.py --check` from repository root (no Python third-party package required).
2. Run `python stroke-learning/scripts/validate-specialist-geometry.py` (validates 283 Mesh index references, finite positions, source SHA-256 and missing normals).
3. `npm ci` from repository root; the root postinstall builds the lesson static export with `NEXT_PUBLIC_BASE_PATH=/learning`.
4. `npm --prefix stroke-learning run lint` then `npm --prefix stroke-learning run test`.
5. Verify output `stroke-learning/out/atlas/index.html` and `out/models/specialist-v2/allen-human-brain-v1.4.glb` exist.
6. Browser: navigate after login to `/learning/atlas/`, verify geometry loads, picking works on mouse/touch, search/filter/isolation/layer controls, clipping, screen readers, mobile performance, and fallback WebGL behavior.
7. Keep Render deployment on `main` only until manual clinical review and product owner sign-off.

## Completion gates not yet cleared

- **Clinical anatomy**: medical reviewers confirm L/R orientation, anatomy labels, realistic landmarks and label/crosswalk consistency. Capture signed review for each learning claim.
- **Arterial 3D**: must source a separate licensed CTA/MRA/DSA or validated vascular geometry, register it with landmarks to this template (or build both from common source), validate vessel topology and variants; no arbitrary procedural tube overlay.
- **Vascular territory**: specialist reviewers approve mapping from atlas structure IDs to ACA/MCA/PCA/vertebrobasilar and perforator territories, with limitations/variability.
- **3D performance**: measure median and p95 FPS/VRAM/load times on target desktop and phones; implement LOD/meshopt if necessary.
- **Learning**: peer-review modules, clinical localisation question bank, imaging correlations and bilingual descriptions.
- **Publication**: full test matrix + approved staging/production deployment (separate approval gate).


## Expert review worksheet

`docs/specialist-atlas-medical-review.csv` enumerates each anatomical mesh with source ontology IDs and blank fields for laterality validation, vascular supply, localisation, independent references, reviewer and review date. Every review_status begins as `pending`; the file is **not** evidence of approval.

## Browser QA

The isolated GitHub Actions workflow builds the Next.js export, serves it under `/learning/`, runs headless Chromium WebGL2 interaction checks, and saves a screenshot as a workflow artifact. Local Windows runner access to Node was blocked; do not claim local browser QA succeeded before the CI browser job reports success.


## Detailed cortical surface: independent atlas source

The Surface mode now offers a new detailed cortical reference from [Brain Project](https://github.com/itayinbarr/brainproject), Z-Anatomy contributors and BodyParts3D / DBCLS. Derivative asset `public/models/specialist-v2/cortical-surface-zanatomy.glb` is licensed **CC BY-SA 4.0** with attribution and changes recorded in `CORTICAL_SURFACE_NOTICE.md`. A Blender 5.2 headless extraction from the original source retains 142 selected named cortical/cerebellar Mesh (229,540 triangles) and left/right node IDs. It does not fabricate extra anatomy.

The original Allen Human Reference Atlas remains the independent deep-anatomy dataset (283 Mesh, CC BY 4.0). **These meshes have separate coordinate systems and must not be overlaid or treated as registered anatomical landmarks.** A dedicated source switch in the Viewer separates them. The new cortical surface contains no photographic tissue textures, so the more detailed shape is not yet photorealistic. Medical/surgical use and specialist teaching claims remain blocked pending expert review.

Visual QA must check the default detailed surface, selection of a cortical landmark, the HRA thalamus lesson, source switching, and mobile viewport usability. GitHub staging artifacts are not deployed to Render production.
