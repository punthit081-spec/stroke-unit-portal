export const learningModules = [
  {
    id: "territories", href: "/territories", title: "สำรวจแผนที่หลอดเลือดสมอง",
    description: "เริ่มจากโครงสร้างสมองและเชื่อมตำแหน่งกับอาการ",
    objectives: ["สำรวจบริเวณหลอดเลือดในโมเดลสมอง", "ทบทวนอาการและข้อควรระวังของบริเวณที่เลือก"]
  },
  {
    id: "simulator", href: "/simulator", title: "แบบจำลองภาวะสมองขาดเลือด",
    description: "เปรียบเทียบภาพจำลองเมื่อเปลี่ยนเวลาและโหมด reperfusion",
    objectives: ["ทดลองปรับเวลาและเปรียบเทียบโหมดจำลอง", "อธิบายข้อจำกัดของแบบจำลองเพื่อการเรียนรู้"]
  },
  {
    id: "nihss", href: "/nihss", title: "ทบทวนการประเมิน NIHSS",
    description: "อ่านหลักการประเมินและจุดที่มักสับสนในแต่ละหัวข้อ",
    objectives: ["สำรวจหัวข้อการประเมิน NIHSS", "ทบทวนข้อผิดพลาดที่พบบ่อยและข้อจำกัดของการประเมิน"]
  },
  {
    id: "nursing", href: "/nursing", title: "ทบทวนการพยาบาล Stroke Unit",
    description: "เชื่อมการสังเกตอาการกับประเด็นการดูแลในบทเรียน",
    objectives: ["ทบทวนหัวข้อการพยาบาลและประเด็นเฝ้าระวัง", "แยกเนื้อหาเพื่อเรียนรู้ออกจากแนวปฏิบัติของโรงพยาบาล"]
  },
  {
    id: "cases", href: "/cases", title: "ฝึกคิดผ่านกรณีศึกษา",
    description: "ลองตอบคำถามจากเคสสมมติและอ่านเหตุผลประกอบ",
    objectives: ["ฝึกตอบคำถามในกรณีศึกษาที่เลือก", "ทบทวน feedback และเหตุผลของแต่ละคำตอบ"]
  }
] as const;

export type LearningModuleId = (typeof learningModules)[number]["id"];

export function isLearningModuleId(value: unknown): value is LearningModuleId {
  return learningModules.some((module) => module.id === value);
}

export function moduleForPath(pathname: string) {
  return learningModules.find((module) => module.href === pathname.replace(/\/$/, ""));
}
