# Stroke Unit Interactive Learning Platform — Phase 1 Design

**วันที่:** 2026-08-25  
**สถานะ:** Approved by delegated authority — ผู้ใช้มอบหมายให้ทีม AI ทั้ง 5 ตัววิจัย แบ่งงาน ตัดสินใจ และเริ่มพัฒนาได้โดยไม่ต้องรอการอนุมัติย่อย  
**หลักการ:** อัปเกรดระบบเดิม ไม่สร้างใหม่

## 1. เป้าหมาย

พัฒนาเว็บ e-learning ภาษาไทยสำหรับบุคลากรสุขภาพให้สามารถ:

1. เชื่อม **anatomy → vascular territory → clinical signs → NIHSS → nursing priorities → case reasoning** ได้เป็นลำดับ
2. เรียนด้วยการลงมือทำ ไม่ใช่เพียงอ่านข้อความ
3. ได้ feedback ทันทีและกลับมาทบทวนแบบ retrieval practice / spaced review ซึ่งมีหลักฐานสนับสนุนใน health-professions education.[9][10]
4. ตรวจย้อนกลับได้ว่าแต่ละ medical claim อ้างอิงแหล่งใด ทบทวนเมื่อใด และส่วนใดยังรอผู้เชี่ยวชาญ
5. ใช้งานได้ดีบนโน้ตบุ๊กโรงพยาบาลและมือถือ พร้อม WCAG 2.2 AA เป็นเป้าหมาย.[11]

## 2. ขอบเขตที่ไม่ทำใน Phase 1

- ไม่ rewrite Next.js app, 3D brain viewer หรือ CT viewer
- ไม่ต่อ Directus/backend/auth ในช่วงนี้; รักษา static export และค่าโฮสต์ต่ำ
- ไม่ใช้ simulator เป็นเครื่องมือทำนายผู้ป่วยจริง
- ไม่ทำให้ “24-hour EVT window” กลายเป็น tissue clock แบบเหมารวม
- ไม่ใส่คำสั่งการรักษา/ขนาดยาเฉพาะราย
- ไม่เผยแพร่ raw DICOM; ใช้เฉพาะ web-safe derivatives ใน `public/ct-learning`

## 3. Source of truth

- **Canonical application:** `C:/Users/HP/Desktop/stroke_project`
- **Raw imaging source:** `CT for stroke learning/` — local-only, git-ignored
- **Codex archive:** `C:/Users/HP/Documents/Codex/2026-07-31/c-users-hp-desktop-stroke-project` — ใช้เฉพาะกู้ scripts สำหรับสร้าง CT assets
- `CODE_REVIEW_REPORT.md` เป็น historical report; หลายข้อถูกแก้แล้ว จึงห้ามใช้เป็นสถานะปัจจุบันโดยไม่ตรวจโค้ดจริง

## 4. ทีม AI และหน้าที่ถาวร

| AI | หน้าที่หลัก | เหตุผล |
|---|---|---|
| **GPT 5.6 sol** | Product lead, orchestrator, final integrator | รวมข้อเสนอ ตัด scope ตัดสินข้อขัดแย้ง และรับผิดชอบผลลัพธ์สุดท้าย |
| **Gemini 3.1 Pro** | Medical Evidence & Learning Science Director | โมเดลรองรับ multimodal/long-context และงาน reasoning/coding/agentic ตาม model card.[1] ตรวจ guideline, medical wording, learning objectives และ citation coverage |
| **DeepSeek V4 Pro** | Independent Architecture, Algorithms & QA Lead | ผู้พัฒนาระบุจุดแข็งด้าน agentic coding, STEM/coding reasoning และ long context.[2] ตรวจ simulator contract, tests, security และ performance โดยไม่เป็นผู้อนุมัติ clinical content |
| **Kimi K2.7** | Long-horizon Implementation & Integration Lead | ออกแบบมาสำหรับ repository-scale, long-horizon coding และ agentic workflows.[3] ลงมือแก้หลายไฟล์แบบรักษา architecture เดิมและทำ regression tests |
| **MiniMax M3** | UI/UX, 3D, Multimodal & Accessibility Lead | ผู้พัฒนาระบุ frontier coding, 1M context และ native multimodality.[4] ดูแล visual system, CT/3D experience, responsive design และ WCAG |

### Review rule

งานทุกก้อนต้องผ่านอย่างน้อย 2 ด่าน:

1. **Domain review:** Gemini สำหรับ medical/learning หรือ MiniMax สำหรับ UI
2. **Independent QA:** DeepSeek ตรวจ spec, logic, tests และ regression

GPT เป็นผู้รวมผล; Kimi เป็น implementer หลัก ไม่เป็น reviewer ของงานตัวเองเพียงคนเดียว

## 5. Product direction

### Concept: “Neuro Chart”

ภาพรวมเป็น **dark radiology workspace + clinical teaching atlas** ไม่ใช่ SaaS dashboard ทั่วไป

- พื้นหลัง deep slate/ink; cyan ใช้กับ selection, amber กับ caution, artery red เฉพาะ alarm
- ลด glow บน card ปกติ เหลือ glow เฉพาะ active state
- ตัวเลข NIHSS, เวลา, slice และ physiology ใช้ tabular/monospace treatment
- Thai-primary, English-secondary อย่างสม่ำเสมอ
- เนื้อหาอ่านง่ายก่อนความสวย: interactive text อย่างน้อย 11–12 px และ touch target เป้าหมาย 40 px (สูงกว่า WCAG 2.2 AA minimum 24 px)

## 6. Learner journey

หน้าแรกเปลี่ยนจาก “feature directory” เป็น “เส้นทางเรียน” โดยยังเก็บ feature cards เดิม:

1. **Locate** — anatomy + vascular territories
2. **See** — CT orientation, windows, early ischemic signs และข้อจำกัดของ NCCT
3. **Assess** — NIHSS exact scoring principles
4. **Protect** — Stroke Unit nursing priorities และ escalation
5. **Decide** — fictional case reasoning
6. **Retrieve** — Quick Check และ revisit queue

ผู้เรียนสามารถเริ่มจาก module ใดก็ได้ แต่หน้าแรกจะแสดง:

- ความคืบหน้าในเครื่อง (`localStorage`, ไม่มีบัญชี)
- “เรียนต่อจากจุดล่าสุด”
- จำนวน module ที่จบและคะแนน Quick Check ล่าสุด
- ปุ่ม reset progress ที่ชัดเจน

## 7. Learning mechanics

### 7.1 Completion

แต่ละ module มี learning objectives 2–4 ข้อและปุ่ม “จบบทนี้” หลังอ่าน/ทำ interaction สำคัญแล้ว สถานะเก็บใน localStorage เท่านั้น

### 7.2 Retrieval practice

เพิ่ม Quick Check แบบ low-stakes 6 ข้อ:

- vascular localization 2 ข้อ
- CT/imaging limitation 1 ข้อ
- NIHSS scoring rule 1 ข้อ
- nursing safety 1 ข้อ
- case integration 1 ข้อ

ให้ feedback หลังตอบแต่ละข้อ พร้อมเหตุผลและ evidence links ไม่ใช้คะแนนเป็นการรับรองสมรรถนะ การใช้ retrieval practice สอดคล้องกับหลักฐานว่าการดึงข้อมูลจากความจำช่วย retention/comprehension ใน health professions.[9] Spaced repetition meta-analysis ใน medical education รายงานผลรวมที่สนับสนุนวิธีนี้.[10]

### 7.3 Revisit queue

คำถามที่ตอบผิดจะเข้า “ทบทวนอีกครั้ง” และกลับมาแสดงใน session ถัดไปอย่างง่าย ไม่สร้าง adaptive algorithm ซับซ้อนใน Phase 1

## 8. Medical evidence governance

### 8.1 Evidence registry

เพิ่ม `data/evidence.ts` เป็น registry เดียว:

- `id`
- `title`
- `organization`
- `year`
- `url`
- `type` (`guideline | official-scale | systematic-review | trial | imaging-reference`)
- `lastVerifiedAt`
- `scope`

Medical content ใช้ `evidenceIds` เพื่อผูกกับ registry; UI แสดง “หลักฐานอ้างอิง” และ “ตรวจ URL ล่าสุดเมื่อ …”

### 8.2 Source hierarchy

1. AHA/ASA 2026 Acute Ischemic Stroke guideline เป็นแหล่งหลักสำหรับ acute management และระบุว่า alteplase หรือ tenecteplaseใช้ได้ในผู้ป่วยที่เข้าเกณฑ์ภายใน 4.5 ชั่วโมง รวมถึง extended-window thrombolysis เฉพาะผู้ป่วยที่คัดเลือกด้วย advanced imaging.[5]
2. Official NINDS NIH Stroke Scale เป็นแหล่งหลักสำหรับ scoring instructions.[7]
3. ESO guideline ใช้ cross-check BP/IVT/EVT และความแตกต่างระหว่างแนวทาง.[8]
4. งานวิจัย/primary trials ใช้เมื่อ guideline อ้างถึงหรือเมื่อสอน imaging/selection concepts

### 8.3 Phase-1 clinical corrections

- เพิ่ม exact NIHSS 1b rule: aphasic/stuporous patient ที่ไม่เข้าใจคำถามได้ 2; barrier ที่ไม่ใช่ aphasia เช่น intubation/language barrier ได้ 1 ตาม official form.[7]
- เพิ่ม post-thrombolysis warning เรื่อง orolingual angioedema โดยระบุว่าเป็น airway emergency และต้องใช้ local emergency pathway
- เพิ่ม cerebellar infarction warning เรื่อง obstructive hydrocephalus/brainstem compression และ urgent specialist/neurosurgical escalation
- เปลี่ยนคำ “rtPA” ใน learner-facing copy เป็น “IV thrombolysis (alteplase or tenecteplase, per protocol)” เมื่อกล่าวโดยรวม เพื่อสอดคล้องกับ guideline 2026.[5]
- แสดง BP thresholds เฉพาะในบริบท IV thrombolysis/post-IVT พร้อมคำอธิบายว่าไม่ใช่ universal target สำหรับ AIS ทุกคน; หลีกเลี่ยง intensive SBP target <140 หลัง IVT/EVT เพราะ guideline 2026 ระบุว่าไม่ให้ประโยชน์และอาจเป็นอันตรายบางบริบท.[5]
- ทุกการแก้ clinical content ยังคงสถานะ `requiresExpertReview` จนกว่าจะผ่าน stroke specialist/local protocol review

## 9. Simulator contract

### Decision

คงช่วงจำลอง **0–360 นาที (0–6 ชั่วโมง)** ใน Phase 1 และทำ contract ให้ชัดเจน แทนการขยายเป็น 24 ชั่วโมง

เหตุผล:

- 24-hour EVT eligibility เป็น selection framework สำหรับผู้ป่วยบางกลุ่ม ไม่ใช่หลักฐานว่าทุก tissue trajectory เหมือนกัน
- model ปัจจุบันเป็น teaching visualization ไม่ใช่ validated perfusion model

### Changes

- ทำ `SIMULATION_MAX_MINUTES = 360` เป็น source of truth เดียวใน model/store/UI
- ตัด/ไม่เปิดใช้ enum modes ที่ model ยังไม่รองรับ
- เปลี่ยน label จาก `%` เป็น **relative teaching index** หรือ normalize แยกแต่ละ indicator โดยไม่ทำให้ผู้เรียนเข้าใจว่าค่าทั้งสี่ต้องรวมเป็น 100
- เพิ่มข้อความ “conceptual model — not patient prediction” ใกล้กราฟ ไม่ซ่อนไว้ท้ายหน้า
- เพิ่ม unit tests สำหรับ bounds, monotonicity ที่ตั้งใจ และ reperfusion timing

## 10. Phase 1 implementation scope

### A. Engineering safety

- Git baseline + branch `ai-team/phase-1`
- `.gitignore` กัน `.env*`, raw DICOM, build outputs และ dependencies
- เพิ่ม ESLint 9 flat config ให้ `npm run lint` ทำงานจริง
- เพิ่ม Vitest + lightweight test suite สำหรับ ischemia model, review mapping/filter และ learning progress
- Quality gate: `npm run lint`, `npm run test`, `npx tsc --noEmit`, `npm run build`

### B. Learning experience

- `data/learning.ts`: module metadata + objectives + Quick Check questions
- `lib/learningProgress.ts`: versioned localStorage schema และ pure reducers/helpers
- `components/learning/LearningPath.tsx`
- `components/learning/QuickCheck.tsx`
- หน้าแรกแสดง progress/continue/revisit queue โดยรักษา Hero/3D เดิม

### C. Evidence experience

- `data/evidence.ts`
- `components/evidence/EvidencePanel.tsx`
- ผูก evidence กับ NIHSS, nursing, cases และ simulator learning notes ที่แก้ใน Phase 1
- แสดง last-reviewed / needs-expert-review อย่างตรงไปตรงมา

### D. UI/accessibility

- Skip-to-content link + `<main id="main-content">`
- แก้ mobile top navigation ไม่ให้มี scrollbar ที่เห็นชัด และใช้ Thai-primary labels
- เพิ่มขนาดข้อความ/target ที่เล็กเกินไปใน CT/3D controls ที่แตะใน Phase 1
- เพิ่ม `aria-live` สำหรับ Quick Check, progress และ selected structure เท่าที่ทำได้โดยไม่ rewrite viewer
- ลด glow บน static cards และเพิ่ม visual hierarchy ของ Learning Path

### E. Reproducibility

- นำ CT-generation/inspection scripts ที่มีคุณค่าจาก Codex archive มาไว้ `scripts/ct-pipeline/`
- เพิ่ม README ระบุ dependencies, source provenance และขั้นตอน de-identification
- ไม่ย้าย raw DICOM เข้า `public/` หรือ Git

## 11. Acceptance criteria

1. หน้าเดิมทั้งหมด `/`, `/territories`, `/simulator`, `/cases`, `/nihss`, `/nursing`, `/content-review` ยังใช้งานได้
2. static build สร้าง route เดิมและ learner experience ใหม่ครบ
3. lint/test/typecheck/build ผ่าน exit code 0
4. ผู้เรียนสามารถทำ Quick Check, refresh แล้ว progress ยังอยู่, reset ได้ และไม่มี hydration error
5. simulator ไม่แสดง 4 indicators ในลักษณะที่สื่อว่าต้องรวมเป็น 100%
6. NIHSS 1b, post-thrombolysis angioedema, cerebellar hydrocephalus และ IVT terminology มี evidence links
7. mobile 360 px ไม่มี page-level horizontal overflow จาก navigation
8. keyboard เข้าถึง skip link, navigation, Quick Check และ completion controls ได้
9. `.env.local` และ raw DICOM ไม่ถูก track ใน Git
10. ไม่มี patient-specific advice และทุก clinical threshold ระบุบริบท/แหล่ง/สถานะ expert review

## 12. Phase 2 หลัง Phase 1 ผ่าน

- ขยาย question bank + spaced-review scheduling
- CT early-sign curriculum (ASPECTS concepts โดยแยกจากการรับรอง/diagnosis)
- pre/post assessment และ learning analytics แบบ local-first
- performance budget + CT thumbnails
- Directus adapter เมื่อ content governance พร้อม
- specialist sign-off workflow และ release checklist

## Sources

[1] https://deepmind.google/models/model-cards/gemini-3-1-pro — Gemini 3.1 Pro model card
    > "Gemini 3.1 Pro can comprehend vast datasets and challenging problems from massively multimodal information sources, including text, audio, images, video, and entire code repositories."
[2] https://api-docs.deepseek.com/news/news260424 — DeepSeek V4 release
    > "Enhanced Agentic Capabilities: Open-source SOTA in Agentic Coding benchmarks."
    > "World-Class Reasoning: Beats all current open models in Math/STEM/Coding, rivaling top closed-source models."
[3] https://www.kimi.com/resources/kimi-k2-7-code — Kimi K2.7 Code
    > "Kimi K2.7 Code is optimized for these long-horizon scenarios. Compared with K2.6, it follows instructions more reliably in long contexts and achieves higher end-to-end task success rates, making it better suited for complex software engineering workflows."
[4] https://minimax.io/blog/minimax-m3 — MiniMax M3
    > "M3 reaches frontier-level performance on specialized tasks such as coding and agentic work. It uses MSA (MiniMax Sparse Attention), a new attention architecture proposed by our team, and supports ultra-long context windows of up to 1M tokens. To much anticipation, it is also a natively multimodal model that supports image and video input and can operate a desktop computer."
[5] https://professional.heart.org/en/science-news/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-stroke/top-things-to-know — AHA ASA 2026 AIS guideline highlights
    > "Given numerous international trials showing noninferiority and the potential advantages of intravenous tenecteplase compared with alteplase, the new guidelines endorse the use of either alteplase or tenecteplase in the 4.5- hour thrombolytic treatment window."
    > "Therefore, intensive systolic BP lowering to <140 mm Hg is not recommended even in the setting of complete reperfusion (e.g., Thrombolysis In Cerebral Infarction grade 3 flow)."
[7] https://www.ninds.nih.gov/sites/default/files/2025-03/KnowStroke_NIHStrokeScale_March2025_508c.pdf — NINDS NIH Stroke Scale 2025
    > "Aphasic and stuporous patients who do not comprehend the questions will score 2."
    > "Patients unable to speak because of endotracheal intubation, orotracheal trauma, severe dysarthria from any cause, language barrier, or any other problem not secondary to aphasia are given a 1."
[8] https://eso-stroke.org/wp-content/uploads/ESO-GL-_BP-ECS.pdf — ESO blood pressure guideline
    > "In patients with acute ischaemic stroke undergoing treatment with intravenous thrombolysis (with or without mechanical thrombectomy) we suggest maintaining blood pressure below 185/110mmHg before bolus and below 180/105mmHg after bolus, and for 24 hours after alteplase infusion."
[9] https://ncbi.nlm.nih.gov/pmc/articles/PMC12292765 — Retrieval practice in health professions 2025
    > "Retrieval practice (sometimes called ‘the testing effect’, ‘retrieval-based learning’ or ‘test-enhanced learning’) describes the finding that retrieval, or the process of recalling information from the mind, enhances one’s learning and memory."
[10] https://pubmed.ncbi.nlm.nih.gov/41601436 — Spaced repetition in medical education meta-analysis
    > "A meta-analysis including 21,415 learners showed an overall significant effect in favour of spaced repetition study compared to standard studying techniques (standardised mean difference = 0.78; 95% CI 0.56-0.99; p < 0.0001)."
[11] https://www.w3.org/TR/WCAG22 — WCAG 2.2
    > "Following these guidelines will also often make web content more usable to users in general."
