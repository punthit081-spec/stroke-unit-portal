export const lessonIds = ["brain", "nihss", "after-treatment", "bedside", "cases"] as const;
export type LessonId = (typeof lessonIds)[number];
export interface Lesson { id: LessonId; href: string; order: number; title: string; short: string; summary: string; minutes: number }

export const lessons: Lesson[] = [
  { id: "brain", href: "/brain", order: 1, title: "สมองและหลอดเลือด", short: "สมองและหลอดเลือด", minutes: 15,
    summary: "ดูกลีบสมองและหลอดเลือดบนโมเดล 3D แล้วดูว่าถ้าเส้นนั้นตัน ผู้ป่วยจะมีอาการอะไร และต้องเฝ้าระวังอะไร" },
  { id: "nihss", href: "/nihss", order: 2, title: "ฝึกให้คะแนน NIHSS", short: "NIHSS", minutes: 20,
    summary: "ให้คะแนนผู้ป่วยสมมติทีละข้อตามลำดับจริง แล้วดูเหตุผลของแต่ละคะแนน" },
  { id: "after-treatment", href: "/after-treatment", order: 3, title: "24 ชั่วโมงแรกหลังให้ยาละลายลิ่มเลือดและ EVT", short: "24 ชม. แรก", minutes: 10,
    summary: "ต้องตรวจถี่แค่ไหน คุม BP เท่าไร และอาการแบบไหนต้องรายงานทันที" },
  { id: "bedside", href: "/bedside", order: 4, title: "ดูแลข้างเตียง", short: "ข้างเตียง", minutes: 10,
    summary: "การกลืน น้ำตาล ไข้ การลุกจากเตียง ลิ่มเลือดที่ขา และการหกล้ม" },
  { id: "cases", href: "/cases", order: 5, title: "เคสที่อาการเปลี่ยนไปเรื่อยๆ", short: "เคส", minutes: 15,
    summary: "ผู้ป่วยสมมติที่อาการเปลี่ยนตามเวลา เลือกว่าจะทำอะไรก่อน แล้วดูผลที่ตามมา" }
];
export const isLessonId = (value: unknown): value is LessonId => typeof value === "string" && (lessonIds as readonly string[]).includes(value);
export const lessonById = (id: LessonId): Lesson => lessons.find((lesson) => lesson.id === id) as Lesson;

/** เปลี่ยนเป็น true เมื่อแพทย์ของหอตรวจเนื้อหาแล้วเท่านั้น */
export const physicianReviewed = false;
