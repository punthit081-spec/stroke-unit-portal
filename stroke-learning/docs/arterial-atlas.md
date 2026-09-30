# Cerebral arterial teaching layer

Open Territories → Anatomy → **หลอดเลือด 3D**. The original anatomy viewer remains available via the back button, retaining its selection and exposure.

This is an authored, symmetric 3D schematic, **not angiography, CTA/MRA reconstruction, an atlas registration, or a patient segmentation**. It shows ICA, ACA, MCA, PCA, vertebral, basilar, anterior communicating and posterior communicating arteries, plus representative deep perforators. Radii, counts and placement are illustrative. Do not use its geometry for localization, measurement or procedural planning.

The user can rotate/zoom, choose standard or inferior views, select a vessel by clicking or by the accessible dropdown, highlight it in gold, isolate it, and toggle a faint anatomical context. Color identifies groups, not blood flow, contrast timing or pathology. Left/right follows the brain (+X is left). The existing vascular-territory mode remains a separate feature.

Geometry is defined locally in `data/cerebralArteries.ts` and rendered as smooth tubes. No new library, external asset request, patient data or persistent storage is introduced. Original BrainFacts geometry and attribution are retained. Topology tests cover network connectivity, communicating junctions and laterality. They do not establish anatomical fidelity.

Anatomical references:
- https://www.ncbi.nlm.nih.gov/books/NBK534861/
- https://pubmed.ncbi.nlm.nih.gov/30692833/ (MRA study of anatomical variation)

Actual angiography support requires an appropriate de-identified CTA/MRA/DSA series and a separate image/segmentation workflow. Do not relabel this schematic as a scan or silently treat existing non-angiographic CT slices as angiography.

## Anatomical revision and learning layers (2026-09-27)

The revision corrects two specific relationships; it does not certify the remaining hand-authored paths as accurate anatomy:

| Relationship | Previous schematic | Revised schematic | Basis |
| --- | --- | --- | --- |
| PCom origin | Same point as ICA terminal bifurcation | Separate ICA point proximal to ACA/MCA bifurcation | Neuroangiography review below |
| BA relation to pons | Upper path extended posteriorly into the modeled brainstem | Pontine control points lie anterior to the bundled pons; PCA then curves laterally/posteriorly | Pontine arterial anatomy and local mesh bounds |
| Deep penetrating branches | Omitted | Bilateral representative LSA from M1, posterior TPA from P1, and paramedian pontine branches from BA | Angiographic and cadaver studies below |

The bundled pons has local bounds approximately X −2.43 to +2.59, Y 1.73 to 4.93, Z −2.48 to +0.40. Midbrain anterior bound is about Z +0.38. BA pontine control points now have Z +0.65 to +0.95; +Z means anterior. This is a coarse geometric check, not vascular registration or validation against imaging. Other cortical routes remain schematic. Cerebellar branches, anterior choroidal artery, recurrent artery of Heubner, other perforators and common variants are not yet represented.

The **major** and **perforator** layers toggle independently. Selecting a hidden vessel from the dropdown enables its layer. Hiding the selected layer clears selection/isolation. Hidden vessels are removed from the interactive mesh tree, so raycasting cannot select them. Perforator descriptions identify the parent vessel; a button selects that parent. The layer shows sample bundles, not the actual number of arteries. Diameter is exaggerated for visibility. No new clinical syndrome mapping is assigned to a perforator bundle.

The **microcirculation view** is a separate, accessible conceptual SVG: arteriole → connected capillary network → venule. Three buttons highlight parts and explain their roles. It is not attached to a 3D brain coordinate and does not simulate perfusion, flow speed, oxygen saturation, occlusion or infarct volume. No time-based animation or invented numerical physiology is used.

Sources for the revision:
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7224980/ — communicating ICA segment and PCom origin.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC7974073/ — angiographic LSA origins and their variation; the model uses a representative M1 origin.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC2817513/ — posterior thalamoperforating branches from P1 and variation.
- https://pmc.ncbi.nlm.nih.gov/articles/PMC10641037/ — pontine branches and perforators.
- https://www.ncbi.nlm.nih.gov/books/NBK53086/ — microvascular architecture and exchange.

Validation includes network continuity, PCom origin before ICA termination, each perforator's parent attachment/laterality, BA control-point orientation, and layer/isolation filtering. These checks protect the schematic's internal consistency; they do not replace anatomical expert review.
