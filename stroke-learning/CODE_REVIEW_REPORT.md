# Code Review — Stroke Unit Interactive Learning Platform

ผู้รีวิว: Senior Full-stack / Healthcare UX / TypeScript-Next.js / Medical Education Safety
ขอบเขต: รีวิวจากโค้ดจริงทั้งหมดใน `app/`, `components/`, `data/`, `lib/`, `types/`, `stores/` + config
การยืนยันที่รันจริง: `tsc --noEmit` ✅ ผ่าน (exit 0), `npm run lint` (eslint .) ✅ ผ่าน (exit 0), `next build` ⚠️ รันไม่จบใน sandbox (เหตุผลในส่วนที่ 3)

---

## 1. สรุปภาพรวม

สถานะ: **ใช้งานได้ (โค้ดคอมไพล์/lint ผ่าน) แต่ feature ของ /content-review ไม่ครบตามที่คาดไว้ และโครงสร้างยัง "พร้อมต่อ Directus" ไม่เต็มที่**

จุดแข็ง
- โครงสร้างโปรเจกต์เป็นระเบียบ แยกชั้น `data` / `types` / `lib/content` (adapter + mappers + filters) / `components` / `stores` ชัดเจน
- TypeScript strict ผ่าน typecheck ทั้งโปรเจกต์ และ eslint ผ่านไม่มี warning
- การแยก medical content ออกจาก UI **ทำได้จริง**: ไม่มีไฟล์ใน `app/` import `@/data` ตรง ๆ เลย ทุกหน้าอ่านผ่าน `contentAdapter` (ยืนยันด้วย grep)
- ถ้อยคำทางการแพทย์ปลอดภัยสม่ำเสมอ (ใช้ "may include / commonly / not localizing by itself", มี disclaimer ทุกหน้า, rtPA/EVT/BP เขียนเป็น educational + protocol-based ไม่ใช่ order)
- `"use client"` วางถูกจุดทุกไฟล์ที่ใช้ hook/clipboard; ไม่พบความเสี่ยง hydration mismatch
- ไม่มี PHI; ทุกเคสระบุชัดว่าเป็น fictional

จุดอ่อนหลัก
- `/content-review` เป็น **read-only dashboard** ไม่มี editable review workflow, ไม่มี localStorage, ไม่มี export changed JSON, ไม่มี "modified locally" indicator (ฟีเจอร์เหล่านี้ "ไม่มีอยู่จริง" ในโค้ด)
- `/content-review` **ไม่มีลิงก์ใน navigation** ใด ๆ เข้าถึงได้เฉพาะพิมพ์ URL เอง
- มี enum สถานะ 3 ชุดและ naming convention 3 แบบที่ทับซ้อนกัน ทำให้ต้อง normalize หลายชั้น และทำให้ badge/filter บางค่าไม่มีวันแสดงผลกับข้อมูล seed ปัจจุบัน
- Adapter เป็น **synchronous** + ถูกเรียกที่ module scope ทำให้การย้ายไป Directus (async) ไม่ใช่การสลับ adapter เฉย ๆ ต้องแก้ทุกหน้า

สิ่งที่ต้องแก้ก่อน (ลำดับ): (1) ตัดสินใจว่า /content-review ต้องเป็น read-only หรือ editable แล้วทำให้ตรงกับเป้าหมาย → (2) เพิ่มลิงก์เข้า /content-review → (3) รวม enum สถานะ/naming ให้เหลือ source of truth เดียว → (4) ปรับ adapter interface ให้รองรับ async ก่อนต่อ Directus

---

## 2. รายการปัญหาแบบมีหลักฐาน

| ระดับ | ไฟล์/ตำแหน่ง | ปัญหา | หลักฐานจาก code | ผลกระทบ | วิธีแก้ที่ชัดเจน |
|---|---|---|---|---|---|
| High | `components/content-review/ContentReviewDashboard.tsx` (ทั้งไฟล์) + grep ทั้งโปรเจกต์ | ไม่มี editable review workflow / ไม่มี localStorage / ไม่มี export changed JSON / ไม่มี "modified locally" indicator | grep `localStorage|sessionStorage` ทั้ง `app components lib stores` = **NONE**. grep `export all|export changed|download|Blob|createObjectURL` ใน `components/content-review` = **NONE**. state ทั้งหมดเป็น `useState` ในหน่วยความจำ: `query, moduleFilter, statusFilter, expandedIds, comfortableMode, largeText, lightMode, copiedLabel` ไม่มี setter ใดแก้ `reviewStatus` ของ item | ผู้ใช้คาดว่าจะ "เปลี่ยน reviewStatus / refresh แล้วค่ายังอยู่ / export changed" — ทำไม่ได้เลยเพราะไม่มีโค้ดส่วนนี้ | ตัดสินใจ scope: ถ้าต้องการ editable ให้เพิ่ม state ของ override + เขียนลง `localStorage` (มี `"use client"` แล้ว ใช้ `useEffect` โหลด/บันทึก) + ปุ่ม "Export changed JSON" (สร้าง `Blob` + `URL.createObjectURL` + `<a download>`) + badge "modified locally". ถ้าตั้งใจให้ read-only ให้แก้เอกสาร/ความคาดหวังแทน |
| High | `components/layout/SidebarNavigation.tsx` (`navigationItems`), `components/layout/TopBar.tsx` (ใช้ `navigationItems` ตัวเดียวกัน) | `/content-review` ไม่มีลิงก์ใน navigation ใด ๆ | `navigationItems` มี 6 รายการ: `/`, `/territories`, `/simulator`, `/cases`, `/nihss`, `/nursing` — ไม่มี `/content-review`. grep `content-review` ในทั้ง `app components` พบเฉพาะในไฟล์ของตัวมันเอง | หน้า review ซึ่งเป็นหัวใจของ workflow เข้าถึงไม่ได้จาก UI ผู้รีวิวต้องรู้ URL เอง | เพิ่มรายการลิงก์ `/content-review` (เช่น icon `ShieldCheck`/`FileSearch`) ใน `navigationItems` หรือทำเป็นลิงก์แยกเฉพาะ role ผู้รีวิว |
| Medium | `lib/content/medicalContentReview.ts` (`mapStatus`), `types/content.ts:27`, `types/medicalContent.ts:12`, `data/directusSeed.ts:48-55` | enum สถานะ 3 ชุดทับซ้อน ทำให้ badge/filter "pending" และ "needs_revision" **ไม่มีวันแสดงผล** กับ seed ปัจจุบัน | `ReviewStatus = draft\|needs_review\|reviewed\|expert_reviewed\|archived`; `ReviewDashboardStatus = pending\|reviewed\|needs_revision\|uncertain`. ใน `directusMeta` ทุก record default `review_status: "reviewed"`, `is_published: true` และไม่มี record ใด archived/draft → `mapStatus` คืน "pending" เฉพาะเมื่อ `isPublished===false`/draft/needs_review, คืน "needs_revision" เฉพาะ archived → ทั้งสองค่าเป็น 0 เสมอ | การ์ดนับสถานะและตัวกรอง 2 ใน 4 ค่าตายตลอด ทำให้ dashboard ดูเหมือนเสียและสื่อสารสถานะรีวิวได้ไม่ครบ | รวมเป็น source of truth เดียว: ใช้ `ReviewStatus` (Directus) เป็นหลัก แล้ว map ตรง ๆ ไป label ที่แสดง หรือเพิ่ม seed ตัวอย่างที่มี `draft`/`archived` เพื่อให้ครบทุกสถานะ และทำ mapping table ที่ครอบคลุมทุกค่า |
| Medium | `types/stroke.ts`, `types/content.ts`, `types/medicalContent.ts` | naming convention 3 แบบสำหรับ field เดียวกัน | "ชื่อภาษาไทย" มี 3 ชื่อ: `titleThai` (stroke.ts), `title_th` (content.ts), `titleTh` (medicalContent.ts). ทำนองเดียวกับ summary/reviewStatus ฯลฯ | ต้องเขียน mapping ซ้ำสองชั้น (`lib/content/mappers.ts` + `medicalContentReview.ts`) เสี่ยง drift และเพิ่มภาระ maintenance | กำหนดมาตรฐานเดียว (แนะนำ snake_case ฝั่ง storage/Directus + camelCase ฝั่ง UI โดยให้ mapper เป็นจุดแปลงจุดเดียว) และรวม normalizer ให้เหลือฟังก์ชันเดียว |
| Medium | `lib/content/contentAdapter.ts` (interface `ContentAdapter`), `app/territories/page.tsx:13`, `app/simulator/page.tsx:15`, `app/nihss/page.tsx:12`, `app/nursing/page.tsx:14`, `app/cases/page.tsx:13`, `components/HeroSection.tsx:13` | adapter เป็น sync และถูกเรียกที่ module scope → ย้ายไป Directus (async) ไม่ใช่การสลับ adapter เฉย ๆ | signature ทุกตัวเป็น sync: `getStrokeTerritories: () => StrokeTerritory[]`. ทุกหน้าทำ `const strokeTerritories = contentAdapter.getStrokeTerritories();` ที่ระดับโมดูล (นอก component) | Directus/PostgreSQL เป็น I/O แบบ async — ต้องเปลี่ยน interface เป็น `Promise<...>` และ refactor ทุก consumer (ดึงข้อมูลใน Server Component / `await`) | ปรับ interface เป็น async ตั้งแต่ตอนนี้ (คืน `Promise`), ย้ายการดึงข้อมูลไป Server Component (`async function Page()` + `await contentAdapter.getX()`) แล้วส่ง props ลง client component ที่ถือ state |
| Medium | `lib/content/medicalContentReview.ts` (imports), `data/directusSeed.ts:1-4,60-161` | dashboard อ่านข้อมูลจากทั้ง legacy data และ directusSeed; directusSeed ถูก derive จาก legacy → มี source ซ้อน | `medicalContentReview.ts` import ทั้ง `strokeTerritories/nihssItems/nursingTopics/strokeCases` (legacy) **และ** `directus*` (derived). `directusSeed.ts` สร้างจาก legacy ด้วย `.map()` | ตอนนี้ตรงกันเพราะ derive แต่หลังต่อ Directus (Directus = source of truth) ไฟล์ legacy + การอ่าน legacy ตรง ๆ ใน dashboard จะกลายเป็น source ที่สอง → เสี่ยงข้อมูลไม่ตรงกัน | กำหนด source เดียว: ให้ dashboard อ่านผ่าน adapter/normalizer เดียวกับหน้า public แทนการอ่าน legacy ตรง และเลิก derive ซ้อนเมื่อ Directus เป็นแหล่งจริง |
| Medium | `components/content-review/ContentReviewDashboard.tsx` (badge "references ok") | badge "references ok" สื่อว่าผ่านการอ้างอิงแล้ว ทั้งที่หมายถึงแค่ flag `references_needed===false` ไม่มี citation จริงผูกกับ item | badge: `item.referencesNeeded ? "references needed" : "references ok"`. `directusMedicalReferences` เป็น record แยก ผูกกันแค่ระดับ collection (`related_collections`) ไม่มี field เชื่อม id ราย item | ในบริบทการแพทย์ การขึ้น "references ok" อาจสื่อความมั่นใจเกินจริงว่าเนื้อหามีแหล่งอ้างอิงรองรับ | เปลี่ยนข้อความเป็นกลาง เช่น "no reference flag" / "reference flag clear" หรือเพิ่ม field เชื่อม reference ราย item ก่อนใช้คำว่า ok |
| Low | `components/HeroSection.tsx` (~บรรทัด stat cards) | ตัวเลขสถิติ hardcode ไม่ผูกกับข้อมูล | literal `["9","territory regions"], ["3","fictional cases"], ["13","NIHSS items"]`. ปัจจุบันตรงกับข้อมูลจริง (territories=9, cases=3, nihss=13) | ถ้าข้อมูลเปลี่ยน ตัวเลขจะค้างเงียบ ๆ | คำนวณจาก `contentAdapter.getStrokeTerritories().length` ฯลฯ |
| Low | `components/content-review/ContentReviewDashboard.tsx` (`toggleExpanded`, article `key`) | `expandedIds` ใช้ `item.id` อย่างเดียว แต่ key ของการ์ดคือ `${item.module}-${item.id}` | `toggleExpanded(item.id)` / `expandedIds.has(item.id)` vs `key={`${item.module}-${item.id}`}` | ปัจจุบันปลอดภัยเพราะ id ทุก record unique ข้าม module (ตรวจแล้วไม่ซ้ำ) แต่ถ้าอนาคต id ซ้ำข้าม module การกดขยายใบหนึ่งจะขยายอีกใบ | ใช้คีย์ขยายเป็น `${item.module}-${item.id}` ให้ตรงกับ React key |
| Low | `ContentReviewDashboard.tsx` (`ContentList key={value}`), `TerritoryInfoPanel.tsx`, `FeedbackPanel.tsx`, `NursingTopicCard.tsx` | ใช้ string value เป็น React `key` | เช่น `{values.map((value) => <li key={value}>...)}` | ปลอดภัยตอนนี้ (ไม่มี string ซ้ำในแต่ละ array) แต่จะ warning/พังถ้ามีข้อความซ้ำ | ใช้ `key={`${index}-${value}`}` หรือ id ที่เสถียร |
| Low | ไม่มี `app/not-found.tsx`, `app/error.tsx`, `app/loading.tsx` | ไม่มี error/loading boundary | ไม่พบไฟล์เหล่านี้ใน `app/` | ตอนนี้ใช้ default ของ Next ได้ แต่เมื่อย้ายไป async Directus จะไม่มี UI ตอน fetch ล้มเหลว/กำลังโหลด | เพิ่ม `loading.tsx`/`error.tsx` โดยเฉพาะก่อนต่อ data ภายนอก |

---

## 3. จุดที่ไม่สามารถยืนยันได้

- **`next build` แบบเต็ม**: รันใน sandbox Linux ไม่จบ เพราะ Next.js 16 ต้องดาวน์โหลด SWC binary `@next/swc-linux-x64-gnu` แต่ใน `node_modules/@next/` มีเฉพาะ `swc-win32-x64-msvc` (โปรเจกต์ถูกพัฒนาบน Windows) และ sandbox เข้าถึง `registry.npmjs.org` ไม่ได้ (`EAI_AGAIN`). นี่เป็นข้อจำกัด environment **ไม่ใช่ปัญหาโค้ด** — หลักฐานสนับสนุนว่าโค้ดน่าจะ build ได้คือ `tsc --noEmit` ผ่าน (exit 0) และ `eslint .` ผ่าน (exit 0). บนเครื่อง Windows ของคุณ (ที่มี swc-win32) ควรรัน `npm run build` ผ่านขั้นนี้ได้ → **กรุณารัน `npm run build` บนเครื่องตัวเองเพื่อยืนยันขั้น bundling**
- **`npm audit --omit=dev`**: รันไม่ได้เพราะไม่มี network ใน sandbox → ยืนยันช่องโหว่ dependency ไม่ได้ ต้องรันบนเครื่องที่ต่อเน็ต
- **พฤติกรรม UI จริงบน browser**: ไม่มี runtime/screenshot จึงยืนยันไม่ได้ว่า SVG brain map, framer-motion, slider ทำงานเป็นภาพตามตั้งใจ (โค้ดถูกต้องเชิงโครงสร้าง แต่ภาพจริงต้องเปิดดู)
- **ความถูกต้องทางการแพทย์เชิงลึก (clinical accuracy)**: ผมตรวจได้แค่ "ความปลอดภัยของถ้อยคำ" ว่าใช้ภาษา educational/protocol-based — **ไม่รับรองความถูกต้องทางคลินิก** ต้องให้ neurologist / stroke nurse educator / pharmacist review (ตรงกับ `reviewer_note` ในโค้ดเอง)

---

## 4. รายการไฟล์ที่ควรแก้

- `components/content-review/ContentReviewDashboard.tsx`
  - ตัดสินใจ scope read-only vs editable; ถ้า editable ให้เพิ่ม override state + localStorage persist + ปุ่ม Export changed JSON + badge modified-locally
  - แก้ `expandedIds` ให้ใช้คีย์ `${item.module}-${item.id}`
  - เปลี่ยนข้อความ badge "references ok" เป็นกลาง
  - (ทางเลือก) ใช้ key ของ list ให้เสถียรขึ้น
- `components/layout/SidebarNavigation.tsx`
  - เพิ่มลิงก์ `/content-review` ใน `navigationItems` (จะผลไปถึง TopBar ด้วยเพราะใช้ array เดียวกัน)
- `lib/content/contentAdapter.ts`
  - ปรับ `ContentAdapter` interface ให้เป็น async (`Promise<...>`) เพื่อรองรับ Directus
- `app/territories/page.tsx`, `app/simulator/page.tsx`, `app/nihss/page.tsx`, `app/nursing/page.tsx`, `app/cases/page.tsx`, `components/HeroSection.tsx`
  - ย้ายการดึงข้อมูลจาก module scope (sync) ไปดึงใน Server Component แบบ `await` แล้วส่ง props ลง client component (เตรียม Directus async)
- `types/content.ts`, `types/medicalContent.ts`, `types/stroke.ts`
  - รวม enum สถานะให้เหลือชุดหลักเดียว และกำหนด naming convention เดียว (storage snake_case ↔ UI camelCase) โดยแปลงที่ mapper จุดเดียว
- `lib/content/medicalContentReview.ts`
  - ทำให้ `mapStatus` ครอบคลุมทุกค่า และเลิกอ่าน legacy ซ้อนกับ directusSeed (อ่านผ่าน source เดียว)
- `data/directusSeed.ts`
  - (ถ้าต้องการให้ dashboard โชว์ทุกสถานะ) เพิ่ม seed ตัวอย่างที่มี `review_status: "draft"` และ `"archived"` เพื่อให้ badge pending/needs_revision มีข้อมูลทดสอบ
- `components/HeroSection.tsx`
  - คำนวณตัวเลขสถิติจากข้อมูลจริงแทน hardcode
- `app/` (เพิ่มใหม่)
  - `loading.tsx` / `error.tsx` เตรียมรับ async fetch ในอนาคต

---

## 5. Prompt สำหรับส่งกลับไปให้ AI ตัวเดิมแก้

> คัดลอกส่วนด้านล่างนี้ไปให้ AI ที่สร้างโปรเจกต์เดิม

```
You are continuing work on the existing "Stroke Unit Interactive Learning Platform"
(Next.js 16 App Router + React 18 + TypeScript strict + Tailwind + Zustand + Framer Motion).

HARD CONSTRAINTS
- Do NOT rebuild from scratch.
- Do NOT change the UI/visual design unnecessarily. Preserve existing layout, theme, components, and features.
- Fix ONLY the verified issues listed below. Do not invent new problems or refactor unrelated code.
- Keep "use client" placement correct and keep tsc + eslint passing.
- After changes, run `npm run lint` and `npm run build` and report results.

CONTEXT THAT IS ALREADY CORRECT (do not "fix" these)
- Medical content is correctly separated from UI: no file in app/ imports @/data directly; pages read via lib/content/contentAdapter.ts. Keep it that way.
- Medical wording is intentionally cautious/educational. Do not make it more clinically assertive.
- tsc --noEmit and eslint currently pass. Keep them green.

ISSUES TO FIX

1) /content-review review workflow is missing features (file: components/content-review/ContentReviewDashboard.tsx)
   - Today the dashboard is read-only: in-memory useState only, no localStorage, no way to change an item's reviewStatus, no export-changed-JSON, no "modified locally" indicator. (Verified: grep found no localStorage/sessionStorage and no Blob/download/export-changed anywhere.)
   - Implement an EDITABLE review workflow:
     a. Allow changing each item's reviewStatus locally (dropdown or buttons on each card).
     b. Persist overrides to localStorage (load on mount via useEffect, save on change). Guard for SSR.
     c. Add a visible "modified locally" badge on items whose status differs from the source data.
     d. Add an "Export changed JSON" button (only changed items) and keep the existing "Copy filtered JSON". Use Blob + URL.createObjectURL + an <a download> for file export.
     e. Make filters operate on the effective (overridden) status.
   - Expected result: I can open /content-review, change a status, refresh the page, and the change persists; I can export only changed items as a downloadable JSON file; changed items show a "modified locally" badge.

2) /content-review is not reachable from navigation (files: components/layout/SidebarNavigation.tsx, components/layout/TopBar.tsx)
   - navigationItems has 6 links and none point to /content-review (TopBar reuses the same array).
   - Add a navigation entry for /content-review (use a sensible lucide icon).
   - Expected result: there is a clickable link to /content-review in the sidebar (and therefore the mobile top nav).

3) Status enums are fragmented and two statuses can never render (files: lib/content/medicalContentReview.ts mapStatus, types/content.ts, types/medicalContent.ts, data/directusSeed.ts)
   - There are 3 status systems: ReviewStatus (draft|needs_review|reviewed|expert_reviewed|archived), ReviewDashboardStatus (pending|reviewed|needs_revision|uncertain), and a legacy boolean reviewRequired.
   - Because every seed record defaults review_status:"reviewed", is_published:true, with no draft/archived records, mapStatus can never return "pending" or "needs_revision" — so two count cards and two filter options are always empty.
   - Fix: make the status mapping cover all states deterministically, and add a few seed records with review_status:"draft" and "archived" in data/directusSeed.ts so every status is represented and testable. Do not delete existing records.
   - Expected result: the four status cards show non-zero, sensible counts; filtering by each status returns matching items.

4) Adapter is synchronous and called at module scope — blocks Directus readiness (files: lib/content/contentAdapter.ts and pages app/territories/page.tsx, app/simulator/page.tsx, app/nihss/page.tsx, app/nursing/page.tsx, app/cases/page.tsx, components/HeroSection.tsx)
   - ContentAdapter methods return arrays synchronously and pages call them at module top-level (e.g. const strokeTerritories = contentAdapter.getStrokeTerritories();).
   - Refactor toward async without changing the UI: change the ContentAdapter interface methods to return Promises; keep localContentAdapter returning resolved promises; move data fetching into Server Components (async page) and pass data as props into the existing client components that hold the useState selection logic. Keep all current visuals/behavior identical.
   - Expected result: pages still render exactly the same, but data is fetched via awaited adapter calls (so a future Directus adapter can be dropped in by swapping the adapter only).

5) Naming convention drift (files: types/stroke.ts, types/content.ts, types/medicalContent.ts, lib/content/mappers.ts, lib/content/medicalContentReview.ts)
   - Same field has 3 names across layers (titleThai / title_th / titleTh, etc.).
   - Standardize: snake_case for the Directus/storage layer, camelCase for the UI layer, and convert in ONE mapper layer. Do not break tsc.
   - Expected result: a single normalizer/mapper is the only place that translates names; types are consistent within each layer.

6) Dashboard reads both legacy data and derived directusSeed (file: lib/content/medicalContentReview.ts)
   - It imports legacy data (strokeTerritories, nihssItems, nursingTopics, strokeCases) AND directusSeed (which is derived from legacy). This creates a second source once Directus becomes the source of truth.
   - Make the review dashboard read from the same single source/adapter the public pages use, instead of reading legacy directly.
   - Expected result: there is exactly one source of truth for content; no duplicated/independent reads.

7) Minor (only if quick, do not risk regressions)
   - components/HeroSection.tsx: compute the "9 / 3 / 13" stat numbers from data length instead of hardcoding.
   - ContentReviewDashboard.tsx: key expanded state by `${item.module}-${item.id}` (match the React key); change the "references ok" badge text to a neutral phrase like "reference flag clear".
   - Add app/loading.tsx and app/error.tsx for the upcoming async data layer.

AFTER YOU FINISH
- Run `npm run lint` and `npm run build`; paste the results.
- Give me a short changelog: which files changed and what each change does.
- Confirm explicitly that no existing page/feature/visual was removed or altered beyond the items above.
```

---

## 6. Checklist หลัง AI ตัวเดิมแก้ (ไว้ตรวจเอง)

- [ ] มีลิงก์เข้า `/content-review` ใน sidebar และ mobile nav กดเข้าได้
- [ ] เปิด `/content-review` แล้วเปลี่ยน `reviewStatus` ของ item ได้
- [ ] refresh หน้าแล้วค่าที่แก้ยังอยู่ (localStorage persist) — และไม่มี hydration error ใน console
- [ ] item ที่แก้แล้วขึ้น badge "modified locally"
- [ ] กด "Export changed JSON" ได้ไฟล์ดาวน์โหลดที่มีเฉพาะ item ที่เปลี่ยน
- [ ] "Copy filtered JSON" และปุ่ม JSON ราย item ยังทำงานพร้อม feedback ("Copied …")
- [ ] filter by module / filter by reviewStatus / search ใช้ค่าหลังแก้แล้ว (effective status)
- [ ] การ์ดนับสถานะทั้ง 4 (pending/reviewed/needs_revision/uncertain) มีตัวเลขสมเหตุผล ไม่ค้างที่ 0 สองช่อง
- [ ] หน้าเดิมทั้งหมด (`/`, `/territories`, `/simulator`, `/cases`, `/nihss`, `/nursing`) ยังแสดงผลและ interactive เหมือนเดิม
- [ ] medical content ยังไม่ถูก hardcode ใน JSX (ยังอ่านผ่าน adapter; ไม่มี `import ... from "@/data"` ใน `app/`)
- [ ] `npm run lint` ผ่าน
- [ ] `npm run build` ผ่านบนเครื่องคุณ
- [ ] (ก่อนต่อจริง) adapter เป็น async และหน้าใช้ `await` — สลับไป Directus adapter ได้โดยไม่แตะ component
