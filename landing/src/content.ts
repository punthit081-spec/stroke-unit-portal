import type { REGIONS } from './stage/formations';

// ตัวเลขและข้อความสรุปมาจากบทคัดย่อใน PubMed ตรวจเมื่อ 28 ธันวาคม 2569
export type TopicId = 'time' | 'reperfusion' | 'unit' | 'swallow' | 'metabolic' | 'pressure';
export const TOPICS: Record<TopicId, string> = {
  time: 'เวลา', reperfusion: 'เปิดหลอดเลือด', unit: 'ดูแลใน stroke unit',
  swallow: 'การกลืน', metabolic: 'ไข้และน้ำตาล', pressure: 'ความดัน'
};

export interface Publication { id: string; title: string; author: string; journal: string; year: number; doi: string; finding: string; topics: TopicId[] }
export const PUBLICATIONS: Publication[] = [
  { id: 'guideline', title: '2026 Guideline for the Early Management of Patients With Acute Ischemic Stroke', author: 'Prabhakaran S และคณะ', journal: 'Stroke', year: 2026, doi: '10.1161/STR.0000000000000513', finding: 'แนวทางของ AHA/ASA สำหรับการดูแลระยะแรกของสมองขาดเลือด', topics: ['reperfusion', 'unit', 'pressure'] },
  { id: 'interact3', title: 'The third Intensive Care Bundle with Blood Pressure Reduction in Acute Cerebral Haemorrhage Trial (INTERACT3)', author: 'Ma L และคณะ', journal: 'Lancet', year: 2023, doi: '10.1016/S0140-6736(23)00806-1', finding: 'ในผู้ป่วยเลือดออกในสมอง การดูแลเป็นชุดที่คุมความดัน น้ำตาล ไข้ และแก้ฤทธิ์ยากันเลือดแข็ง ให้ผลลัพธ์ด้านการช่วยตัวเองดีขึ้น', topics: ['pressure', 'metabolic'] },
  { id: 'langhorne', title: 'Organised inpatient (stroke unit) care for stroke: network meta-analysis', author: 'Langhorne P และคณะ', journal: 'Cochrane Database Syst Rev', year: 2020, doi: '10.1002/14651858.CD000197.pub4', finding: 'ผู้ป่วยที่ดูแลใน stroke unit มีโอกาสรอดชีวิต อยู่บ้าน และช่วยตัวเองได้ที่ 1 ปีสูงกว่า', topics: ['unit'] },
  { id: 'defuse3', title: 'Thrombectomy for Stroke at 6 to 16 Hours with Selection by Perfusion Imaging', author: 'Albers GW และคณะ', journal: 'N Engl J Med', year: 2018, doi: '10.1056/NEJMoa1713973', finding: 'ลากลิ่มเลือดที่ 6–16 ชั่วโมงในผู้ป่วยที่คัดด้วยภาพ perfusion ช่วยตัวเองได้ 45% เทียบกับ 17%', topics: ['time', 'reperfusion'] },
  { id: 'dawn', title: 'Thrombectomy 6 to 24 Hours after Stroke with a Mismatch between Deficit and Infarct', author: 'Nogueira RG และคณะ', journal: 'N Engl J Med', year: 2018, doi: '10.1056/NEJMoa1706442', finding: 'ลากลิ่มเลือดที่ 6–24 ชั่วโมงในผู้ป่วยที่อาการหนักกว่าขนาดเนื้อสมองตาย ช่วยตัวเองได้ 49% เทียบกับ 13%', topics: ['time', 'reperfusion'] },
  { id: 'hermes', title: 'Endovascular thrombectomy after large-vessel ischaemic stroke: a meta-analysis of individual patient data', author: 'Goyal M และคณะ', journal: 'Lancet', year: 2016, doi: '10.1016/S0140-6736(16)00163-X', finding: 'รวมข้อมูลรายคนจาก 5 การทดลอง การลากลิ่มเลือดลดความพิการที่ 90 วัน', topics: ['reperfusion'] },
  { id: 'qasc', title: 'Implementation of evidence-based treatment protocols to manage fever, hyperglycaemia, and swallowing dysfunction in acute stroke (QASC)', author: 'Middleton S และคณะ', journal: 'Lancet', year: 2011, doi: '10.1016/S0140-6736(11)61485-2', finding: 'แนวปฏิบัติเรื่องไข้ น้ำตาล และการกลืนที่พยาบาลเป็นผู้นำ ลดการเสียชีวิตหรือต้องพึ่งพาที่ 90 วัน', topics: ['metabolic', 'swallow', 'unit'] },
  { id: 'ecass3', title: 'Thrombolysis with alteplase 3 to 4.5 hours after acute ischemic stroke', author: 'Hacke W และคณะ', journal: 'N Engl J Med', year: 2008, doi: '10.1056/NEJMoa0804656', finding: 'ให้ alteplase ที่ 3–4.5 ชั่วโมงได้ผลลัพธ์ดีกว่ายาหลอก แต่พบเลือดออกในสมองมากกว่า', topics: ['time', 'reperfusion'] },
  { id: 'guss', title: 'Dysphagia bedside screening for acute-stroke patients: the Gugging Swallowing Screen', author: 'Trapl M และคณะ', journal: 'Stroke', year: 2007, doi: '10.1161/STROKEAHA.107.483933', finding: 'แบบคัดกรองการกลืนข้างเตียงที่ทดสอบเป็นขั้น จากอาหารข้นไปหาของเหลว', topics: ['swallow'] },
  { id: 'saver', title: 'Time is brain—quantified', author: 'Saver JL', journal: 'Stroke', year: 2006, doi: '10.1161/01.STR.0000196957.55928.ab', finding: 'หลอดเลือดใหญ่อุดตันที่ไม่ได้รักษา เสียเซลล์ประสาทเฉลี่ย 1.9 ล้านเซลล์ต่อนาที', topics: ['time'] },
  { id: 'ninds', title: 'Tissue plasminogen activator for acute ischemic stroke', author: 'NINDS rt-PA Stroke Study Group', journal: 'N Engl J Med', year: 1995, doi: '10.1056/NEJM199512143332401', finding: 'ให้ rt-PA ภายใน 3 ชั่วโมง ผลลัพธ์ที่ 3 เดือนดีขึ้น แม้พบเลือดออกในสมองมากขึ้น', topics: ['time', 'reperfusion'] }
];

export interface Lesson { id: string; title: string; href: string; topics: TopicId[] }
export const LESSONS: Lesson[] = [
  { id: 'territories', title: 'แผนที่หลอดเลือด', href: '/learning/territories/', topics: ['reperfusion'] },
  { id: 'simulator', title: 'จำลองสมองขาดเลือด', href: '/learning/simulator/', topics: ['time', 'reperfusion'] },
  { id: 'nihss', title: 'NIHSS', href: '/learning/nihss/', topics: ['unit'] },
  { id: 'nursing', title: 'การพยาบาล stroke', href: '/learning/nursing/', topics: ['swallow', 'metabolic', 'pressure', 'unit'] }
];

// ชื่อและอาการตรงกับบทเรียน (stroke-learning/data/strokeKnowledge.ts)
export interface Territory { id: keyof typeof REGIONS; short: string; name: string; english: string; signs: string[]; watch: string }
export const TERRITORIES: Territory[] = [
  { id: 'mca', short: 'MCA', name: 'หลอดเลือดสมองส่วนกลาง', english: 'Middle cerebral artery', signs: ['ใบหน้าและแขนด้านตรงข้ามอ่อนแรงเด่นกว่าขา', 'ภาษาผิดปกติ เมื่อเป็นซีกเด่น', 'ละเลยครึ่งซีก พบบ่อยเมื่อเป็นซีกขวา', 'ลานสายตาผิดปกติ'], watch: 'คัดกรองการกลืนก่อนให้อาหารหรือน้ำทางปาก' },
  { id: 'aca', short: 'ACA', name: 'หลอดเลือดสมองส่วนหน้า', english: 'Anterior cerebral artery', signs: ['ขาอ่อนแรงเด่นกว่าแขน', 'ความรู้สึกที่ขาผิดปกติ', 'เฉื่อยชา เริ่มทำกิจกรรมเองน้อยลง'], watch: 'ระวังหกล้มตอนย้ายตัว แขนที่ดูปกติทำให้ประเมินแรงขาพลาดได้' },
  { id: 'pca', short: 'PCA', name: 'หลอดเลือดสมองส่วนหลัง', english: 'Posterior cerebral artery', signs: ['ลานสายตาครึ่งซีกผิดปกติ', 'การจำหรือการรับรู้ภาพผิดปกติ', 'ความรู้สึกผิดปกติจากธาลามัส'], watch: 'วางกริ่งและของใช้ในด้านที่ผู้ป่วยมองเห็น' },
  { id: 'vb', short: 'VB', name: 'ระบบเวอร์ทีโบรเบซิลาร์', english: 'Vertebrobasilar system', signs: ['เห็นภาพซ้อน พูดไม่ชัด หรือหน้าเบี้ยว', 'เดินเซ เสียการทรงตัว', 'กลืนลำบาก', 'ระดับความรู้สึกตัวลดลงในรายรุนแรง'], watch: 'รายงานทันทีเมื่อซึมลงหรือการหายใจเปลี่ยน' }
];

export const NEURONS_PER_MINUTE = 1.9e6;
export const EVOLUTION_HOURS = 10;
export const TRIAL_WINDOWS = [
  { id: 'ninds', label: 'NINDS', treatment: 'rt-PA', from: 0, to: 3 },
  { id: 'ecass3', label: 'ECASS III', treatment: 'alteplase', from: 3, to: 4.5 },
  { id: 'defuse3', label: 'DEFUSE 3', treatment: 'ลากลิ่มเลือด', from: 6, to: 16 },
  { id: 'dawn', label: 'DAWN', treatment: 'ลากลิ่มเลือด', from: 6, to: 24 }
];

export const doiUrl = (doi: string) => `https://doi.org/${doi}`;
