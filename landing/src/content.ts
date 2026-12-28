import type { REGIONS } from './stage/formations';

// ชื่อและอาการตรงกับบทเรียน (stroke-learning/data/strokeKnowledge.ts)
export interface Territory { id: keyof typeof REGIONS; short: string; name: string; english: string; signs: string[] }
export const TERRITORIES: Territory[] = [
  { id: 'mca', short: 'MCA', name: 'หลอดเลือดสมองส่วนกลาง', english: 'Middle cerebral artery', signs: ['ใบหน้าและแขนด้านตรงข้ามอ่อนแรงเด่นกว่าขา', 'ภาษาผิดปกติ เมื่อเป็นซีกเด่น', 'ละเลยครึ่งซีก พบบ่อยเมื่อเป็นซีกขวา', 'ลานสายตาผิดปกติ'] },
  { id: 'aca', short: 'ACA', name: 'หลอดเลือดสมองส่วนหน้า', english: 'Anterior cerebral artery', signs: ['ขาอ่อนแรงเด่นกว่าแขน', 'ความรู้สึกที่ขาผิดปกติ', 'เฉื่อยชา เริ่มทำกิจกรรมเองน้อยลง'] },
  { id: 'pca', short: 'PCA', name: 'หลอดเลือดสมองส่วนหลัง', english: 'Posterior cerebral artery', signs: ['ลานสายตาครึ่งซีกผิดปกติ', 'การจำหรือการรับรู้ภาพผิดปกติ', 'ความรู้สึกผิดปกติจากธาลามัส'] },
  { id: 'vb', short: 'VB', name: 'ระบบเวอร์ทีโบรเบซิลาร์', english: 'Vertebrobasilar system', signs: ['เห็นภาพซ้อน พูดไม่ชัด หรือหน้าเบี้ยว', 'เดินเซ เสียการทรงตัว', 'กลืนลำบาก', 'ระดับความรู้สึกตัวลดลงในรายรุนแรง'] }
];

// ค่าเฉลี่ยของหลอดเลือดใหญ่อุดตันที่ไม่ได้รักษา จากบทคัดย่อของ Saver 2006 ตรวจเมื่อ 28 ธันวาคม 2569
export const NEURONS_PER_MINUTE = 1.9e6;
export const NEURONS_SOURCE = 'https://doi.org/10.1161/01.STR.0000196957.55928.ab';
export const EVOLUTION_HOURS = 10;
export const TRIAL_WINDOWS = [
  { id: 'ninds', label: 'NINDS', treatment: 'rt-PA', from: 0, to: 3 },
  { id: 'ecass3', label: 'ECASS III', treatment: 'alteplase', from: 3, to: 4.5 },
  { id: 'defuse3', label: 'DEFUSE 3', treatment: 'ลากลิ่มเลือด', from: 6, to: 16 },
  { id: 'dawn', label: 'DAWN', treatment: 'ลากลิ่มเลือด', from: 6, to: 24 }
];
