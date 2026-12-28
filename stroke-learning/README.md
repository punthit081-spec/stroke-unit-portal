# Stroke E-learning

บทเรียนสำหรับพยาบาล Stroke Unit เปิดที่ `/learning/` ของเว็บวอร์ดหลังล็อกอิน เป็น Next.js แบบ static export

เนื้อหาใช้เพื่อการเรียนเท่านั้น ไม่ใช่เครื่องมือวินิจฉัยหรือแนวทางรักษา ผู้ป่วยในบทเคสเป็นผู้ป่วยสมมติทั้งหมด และทุกบทขึ้นข้อความ “รอแพทย์ของหอตรวจ” จนกว่าจะเปลี่ยน `physicianReviewed` ใน `data/lessons.ts`

## บทเรียน

| เส้นทาง | เนื้อหา |
|---|---|
| `/brain/` | สมองและหลอดเลือด: เลือกดูทีละเส้น (เริ่มที่ Circle of Willis) ภาพ CTA จำลองศีรษะและคอ และอาการเมื่อเส้นนั้นตัน |
| `/nihss/` | NIHSS 15 ข้อย่อยพร้อมผู้ป่วยฝึกให้คะแนน |
| `/after-treatment/` | 24 ชั่วโมงแรกหลังให้ยาหรือทำ EVT |
| `/bedside/` | การดูแลข้างเตียง |
| `/cases/` | เคสที่อาการเปลี่ยนไปเรื่อยๆ |

บทนับว่าเรียนจบเมื่อทำแบบฝึกได้ 80% ขึ้นไป ผลเก็บในเบราว์เซอร์ของเครื่องนั้น

## โครงสร้าง

```text
app/                 หน้าเว็บ
components/atlas/    ภาพ 3D: BrainStage (โมเดล กล้อง การแตะ), LabelLayer (ป้ายชื่อ), LazyStage
components/lesson/   หน้าของแต่ละบทและแบบฝึก
data/                เนื้อหาทั้งหมด: brainParts (ชิ้นที่ถอดได้และขั้นของแถบเลื่อน), explode (ระยะแยกชิ้น), vessels (ปุ่มเลือกเส้นและสี), atlas, symptoms, nihss, care, cases, sources
modeling/            โค้ดที่ปั้นโมเดล (numpy, scipy, Blender)
public/models/       โมเดลที่ปั้นเสร็จแล้ว
```

โมเดลสมองและหลอดเลือดปั้นขึ้นเองจากโค้ดใน `modeling/` ไม่ได้มาจากภาพของผู้ป่วยและไม่ใช้โมเดลของผู้อื่น สร้างใหม่ด้วย `modeling/build.sh` ซึ่งได้ไฟล์ Blender มาด้วย ในไฟล์นั้นทุกชิ้นเป็นวัตถุแยกตาม Collection เลือกวัตถุ `CONTROL` แล้วเลื่อนค่า `explode` เพื่อแยกชิ้น

## คำสั่ง

```bash
npm ci
npm run dev        # http://localhost:3000
npm run lint
npm test
npx tsc --noEmit
npm run build
```
