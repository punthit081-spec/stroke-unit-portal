import explode from "./explode.json";
import { baseName, deepStructures } from "./atlas";

/** ชิ้นของสมองที่ถอดออกได้ ชื่อตรงกับชิ้นใน public/models/su-brain.glb */
export const surfaceParts: Record<string, { color: string; name: string; role: string }> = {
  cortex_frontal: { color: "#e2a48f", name: "Frontal lobe", role: "คุมการเคลื่อนไหวของร่างกายฝั่งตรงข้าม การพูด (Broca มักอยู่ซีกซ้าย) การวางแผน และพฤติกรรม" },
  cortex_parietal: { color: "#e2a48f", name: "Parietal lobe", role: "รับความรู้สึกจากร่างกายฝั่งตรงข้าม และรับรู้ตำแหน่ง ถ้าซีกขวาเสียหาย ผู้ป่วยมักไม่สนใจข้างซ้าย (neglect)" },
  cortex_temporal: { color: "#e2a48f", name: "Temporal lobe", role: "การได้ยิน ความจำ และความเข้าใจภาษา (Wernicke มักอยู่ซีกซ้าย)" },
  cortex_occipital: { color: "#e2a48f", name: "Occipital lobe", role: "การมองเห็น ถ้าเสียหาย ลานสายตาฝั่งตรงข้ามจะหายไป" },
  cerebellum: { color: "#cf8f7c", name: "Cerebellum", role: "คุมการทรงตัว และการประสานงานของแขนขาข้างเดียวกัน" },
  optic: { color: "#f0d27c", name: "Optic nerve และ chiasm (CN II)", role: "ส่งภาพจากตา จุดไขว้อยู่กลางวง Circle of Willis จึงใช้เป็นจุดสังเกตได้" },
  olfactory: { color: "#f0d27c", name: "Olfactory nerve (CN I)", role: "รับกลิ่น วางตัวอยู่ใต้ Frontal lobe" },
  cranial_nerves: { color: "#f0d27c", name: "Cranial nerves จากก้านสมอง", role: "CN III อยู่ใกล้ P-com ถ้าเส้นเลือดโป่งพองตรงนั้นกดเส้นประสาท จะหนังตาตกและรูม่านตาโตได้" }
};
export const brainParts = { ...surfaceParts, ...deepStructures };
export const partGroups: { title: string; parts: string[] }[] = [
  { title: "สมองใหญ่", parts: ["cortex_frontal", "cortex_parietal", "cortex_temporal", "cortex_occipital"] },
  { title: "สมองน้อยและก้านสมอง", parts: ["cerebellum", "midbrain", "pons", "medulla"] },
  { title: "โครงสร้างลึก", parts: ["thalamus", "internal_capsule", "putamen", "caudate", "globus_pallidus", "hippocampus", "amygdala", "corpus_callosum", "ventricles"] },
  { title: "เส้นประสาท", parts: ["optic", "olfactory", "cranial_nerves"] }
];

/** "cortex_frontal" หมายถึงทั้งสองข้าง "cortex_frontal_L" หมายถึงข้างซ้าย */
export const isPart = (part: string, mesh: string) => part === mesh || part === baseName(mesh);
export const isRemoved = (removed: readonly string[], mesh: string) => removed.some((part) => isPart(part, mesh));
export const partTitle = (part: string) => {
  const name = brainParts[baseName(part)]?.name ?? part;
  return /_L$/.test(part) ? `${name} ซ้าย` : /_R$/.test(part) ? `${name} ขวา` : name;
};

/** จุดหยุดบนแถบเลื่อน "ถอดเนื้อสมอง" ระหว่างจุดเลื่อนค้างไว้ตรงไหนก็ได้ */
export type PeelStage = "whole" | "apart" | "deep" | "vessels";
export const peelSteps: { id: PeelStage; at: number; label: string; title: string; about: string }[] = [
  { id: "whole", at: 0, label: "ทั้งก้อน", title: "สมองทั้งก้อน", about: "ชี้หรือแตะส่วนใดก็ได้เพื่อดูชื่อและหน้าที่ แล้วเลื่อนแถบใต้ภาพเพื่อถอดเนื้อสมองออก" },
  { id: "apart", at: 1 / 3, label: "แยกกลีบ", title: "แยกกลีบสมอง", about: "แต่ละกลีบเลื่อนออกจากกัน หน้าตัดสีเข้มที่ขอบคือเนื้อเทา ข้างในสีอ่อนคือเนื้อขาว หลอดเลือดอยู่ที่เดิมตรงกลาง" },
  { id: "deep", at: 2 / 3, label: "ส่วนลึก", title: "โครงสร้างลึก", about: "ถอดสมองใหญ่ออกแล้ว เหลือโครงสร้างลึก ก้านสมอง และสมองน้อย เห็นว่าหลอดเลือดเส้นใดผ่านตรงไหน" },
  { id: "vessels", at: 1, label: "หลอดเลือด", title: "เหลือแต่หลอดเลือด", about: "ถอดเนื้อสมองออกหมด หลอดเลือดอยู่ในตำแหน่งเดิม แตะเส้นบนภาพหรือกดชื่อด้านบนเพื่อดูทีละเส้น" }
];
export const peelStage = (amount: number): PeelStage => (amount < 0.1 ? "whole" : amount < 0.52 ? "apart" : amount < 0.93 ? "deep" : "vessels");
const ramp = (from: number, to: number, value: number) => { const t = Math.min(1, Math.max(0, (value - from) / (to - from))); return t * t * (3 - 2 * t); };
/** สมองใหญ่เลื่อนออกแล้วจางหายก่อน ส่วนที่อยู่ลึกหายทีหลัง สุดแถบเหลือแต่หลอดเลือด */
export function peelOf(mesh: string, amount: number): { apart: number; gone: number } {
  if (/^(cortex_|corpus_callosum)/.test(mesh)) return { apart: ramp(0, 1 / 3, amount), gone: ramp(0.4, 0.62, amount) };
  return { apart: 0, gone: ramp(0.72, 0.97, amount) };
}

/** ระยะที่ชิ้นเลื่อนออกตอนแยก หน่วยซม. (ซ้าย, บน, หน้า) ใช้ค่าเดียวกับไฟล์ Blender */
export function explodeOffset(mesh: string): [number, number, number] | null {
  const move = (explode as Record<string, number[]>)[baseName(mesh)];
  return move ? [/_R$/.test(mesh) ? -move[0] : move[0], move[1], move[2]] : null;
}
/** จุดบนผิวนอกของแต่ละกลีบ ใช้วางป้าย */
export const lobeSpots: Record<string, [number, number, number]> = { cortex_frontal: [4.3, 3.2, 3.8], cortex_parietal: [4, 4.8, -5.8], cortex_temporal: [6.4, -1.5, -1.6], cortex_occipital: [3, 1.2, -9.4] };
