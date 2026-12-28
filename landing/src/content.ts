import type { REGIONS } from './stage/formations';

// ชื่อและอาการตรงกับบทเรียน (stroke-learning/data/strokeKnowledge.ts)
export interface Territory { id: keyof typeof REGIONS; short: string; name: string; english: string; signs: string[] }
export const TERRITORIES: Territory[] = [
  { id: 'mca', short: 'MCA', name: 'หลอดเลือดสมองส่วนกลาง', english: 'Middle cerebral artery', signs: ['ใบหน้าและแขนด้านตรงข้ามอ่อนแรงเด่นกว่าขา', 'ภาษาผิดปกติ เมื่อเป็นซีกเด่น', 'ละเลยครึ่งซีก พบบ่อยเมื่อเป็นซีกขวา', 'ลานสายตาผิดปกติ'] },
  { id: 'aca', short: 'ACA', name: 'หลอดเลือดสมองส่วนหน้า', english: 'Anterior cerebral artery', signs: ['ขาอ่อนแรงเด่นกว่าแขน', 'ความรู้สึกที่ขาผิดปกติ', 'เฉื่อยชา เริ่มทำกิจกรรมเองน้อยลง'] },
  { id: 'pca', short: 'PCA', name: 'หลอดเลือดสมองส่วนหลัง', english: 'Posterior cerebral artery', signs: ['ลานสายตาครึ่งซีกผิดปกติ', 'การจำหรือการรับรู้ภาพผิดปกติ', 'ความรู้สึกผิดปกติจากธาลามัส'] },
  { id: 'vb', short: 'VB', name: 'ระบบเวอร์ทีโบรเบซิลาร์', english: 'Vertebrobasilar system', signs: ['เห็นภาพซ้อน พูดไม่ชัด หรือหน้าเบี้ยว', 'เดินเซ เสียการทรงตัว', 'กลืนลำบาก', 'ระดับความรู้สึกตัวลดลงในรายรุนแรง'] }
];

