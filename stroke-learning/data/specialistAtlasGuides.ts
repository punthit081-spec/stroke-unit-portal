/**
 * Educational *draft* cards, not clinical decision support.
 * Each focus region is a named source mesh, not a vascular-territory estimate.
 */
export interface AtlasGuide {
  id: string;
  label: string;
  subtitle: string;
  meshId: string;
  learningMode: "surface" | "deep";
  location: string;
  role: string;
  clinicalCorrelation: string;
  reviewQuestion: string;
  reference: { label: string; url: string };
}

export const specialistAtlasGuides: AtlasGuide[] = [
  {
    id: "motor",
    label: "Primary motor cortex",
    subtitle: "Cortical localization",
    meshId: "Allen_primary_motor_cortex_L",
    learningMode: "surface",
    location: "บริเวณ Primary motor cortex อยู่ใกล้แนว precentral gyrus ด้านหน้าของ central sulcus",
    role: "บริเวณสำคัญของการเริ่มการเคลื่อนไหวโดยสมัครใจ และมีการจัดเรียง somatotopy",
    clinicalCorrelation: "การบาดเจ็บที่ motor cortex สามารถทำให้เกิดอ่อนแรงของร่างกายด้านตรงข้ามได้ รูปแบบอาการขึ้นกับตำแหน่งและขอบเขตของรอยโรค",
    reviewQuestion: "เปรียบเทียบอาการจากรอยโรค cortical motor กับ posterior limb of internal capsule",
    reference: {
      label: "NCBI — Pyramidal tract lesions",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK540976/"
    }
  },
  {
    id: "thalamus",
    label: "Thalamus",
    subtitle: "Deep localization",
    meshId: "Allen_thalamus_L",
    learningMode: "deep",
    location: "Thalamus เป็นโครงสร้าง deep gray matter อยู่ข้าง third ventricle และมีความสัมพันธ์กับ internal capsule ด้านข้าง",
    role: "เป็น relay และ processing hub สำคัญของระบบรับความรู้สึกและเครือข่ายคอร์เทกซ์หลายวงจร",
    clinicalCorrelation: "อาการ thalamic stroke มีความหลากหลายตามกลุ่มนิวเคลียสและหลอดเลือดที่ได้รับผลกระทบ จึงห้ามอ้างอิงเพียงสีหรือพิกัดจากภาพโมเดลเพื่อวินิจฉัย",
    reviewQuestion: "เหตุใด thalamic infarction จึงไม่ได้แสดงอาการแบบเดียวกันทุกราย?",
    reference: {
      label: "NCBI — Neuroanatomy, Thalamus",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK542184/"
    }
  },
  {
    id: "putamen",
    label: "Putamen",
    subtitle: "Basal ganglia",
    meshId: "Allen_putamen_L",
    learningMode: "deep",
    location: "Putamen เป็นส่วนของ lentiform nucleus อยู่ด้านข้าง internal capsule และมีความสัมพันธ์กับ globus pallidus",
    role: "เป็นส่วนหนึ่งของ basal ganglia circuits ที่เกี่ยวข้องกับการควบคุมการเคลื่อนไหว",
    clinicalCorrelation: "รอยโรคในบริเวณ basal ganglia อาจมีอาการแตกต่างกันตามขอบเขตที่กระทบทางผ่านใกล้เคียง ไม่ควรคาดเดา syndrome จากชื่อ Mesh อย่างเดียว",
    reviewQuestion: "ตำแหน่งของ putamen เทียบกับ thalamus และ internal capsule เป็นอย่างไร?",
    reference: {
      label: "NCBI — Internal capsule relationships",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK542181/"
    }
  },
  {
    id: "pons",
    label: "Pons",
    subtitle: "Posterior circulation",
    meshId: "Allen_basilar_part_of_pons_L",
    learningMode: "deep",
    location: "Pons อยู่ระหว่าง midbrain กับ medulla และอยู่ด้านหน้าต่อ cerebellum",
    role: "มีทั้ง long tracts และ nuclei/connection ที่เกี่ยวข้องกับการเคลื่อนไหว การรับความรู้สึก และ cranial nerve functions",
    clinicalCorrelation: "อาการ brainstem stroke ต้องพิจารณาความสัมพันธ์ของทางเดินประสาทและ nuclei หลายชุดร่วมกับภาพถ่ายรังสี ไม่ใช่ตีความจากการ highlight pons เพียงจุดเดียว",
    reviewQuestion: "การแยกตำแหน่งใน pons กับ supratentorial lesion ต้องดูสัญญาณใดบ้าง?",
    reference: {
      label: "NCBI — Pyramidal tract lesions",
      url: "https://www.ncbi.nlm.nih.gov/books/NBK540976/"
    }
  }
];
