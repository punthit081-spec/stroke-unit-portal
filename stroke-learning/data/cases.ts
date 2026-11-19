import type { StrokeCase } from "@/types/stroke";

export const strokeCases: StrokeCase[] = [
  {
    id: "case-left-mca-aphasia",
    title: "Case 01: พูดไม่ออกและแขนขาขวาอ่อนแรง",
    ageRange: "อายุประมาณ 60-70 ปี",
    chiefComplaint: "ญาติพบว่าพูดลำบากและแขนขาขวาอ่อนแรงเฉียบพลัน",
    lastKnownWell: "ประมาณ 90 นาที ก่อนมาถึง",
    presentingSymptoms: [
      "พูดออกเป็นคำสั้น ๆ เข้าใจคำสั่งง่าย ๆ ได้บางส่วน",
      "มุมปากขวาตก",
      "แขนขวาอ่อนแรงเด่นกว่าขาขวา",
      "กลืนลำบากยังไม่ทราบ ต้องรอคัดกรอง"
    ],
    vitalSigns: [
      "BP สูงกว่าปกติ ต้องติดตามตาม stroke protocol",
      "SpO2 อยู่ในเกณฑ์รับได้ขณะให้ออกซิเจนตามข้อบ่งชี้",
      "Glucose bedside ไม่ต่ำ"
    ],
    neuroFindings: [
      "Right facial droop",
      "Right arm drift มากกว่า right leg drift",
      "Expressive aphasia suspected",
      "Possible right sensory change"
    ],
    ctSummary:
      "Non-contrast CT: no obvious acute hemorrhage in this educational scenario. Early ischemic change is not emphasized.",
    riskFactors: ["Hypertension", "Atrial fibrillation history", "Medication adherence unclear"],
    likelyTerritory: "left-mca",
    syndrome: "Dominant hemisphere MCA syndrome, educational localization only",
    questions: [
      {
        id: "territory",
        prompt: "อาการทางภาษาและอาการอ่อนแรงในกรณีนี้สัมพันธ์กับเขตหลอดเลือดใดมากที่สุด?",
        options: ["MCA ซ้าย", "MCA ขวา", "ACA ซ้าย", "PCA ขวา"],
        correctAnswer: "MCA ซ้าย",
        feedback: "การใช้ภาษาผิดปกติร่วมกับใบหน้าและแขนขวาอ่อนแรงเด่นกว่าขา สนับสนุนรอยโรคในเขต MCA ซ้าย ต้องพิจารณาร่วมกับผลตรวจระบบประสาทและภาพสมอง"
      },
      {
        id: "swallow",
        prompt: "ก่อนให้น้ำ อาหาร หรือยาทางปาก ควรดำเนินการอย่างไร?",
        options: ["พิจารณาจากระดับความรู้สึกตัวเพียงอย่างเดียว", "รอให้ผ่านการคัดกรองการกลืนตามแนวทางของโรงพยาบาล", "ให้ยาทางปากก่อน แล้วค่อยประเมินเมื่อถึงมื้ออาหาร", "ประเมินจากความชัดของการออกเสียง"],
        correctAnswer: "รอให้ผ่านการคัดกรองการกลืนตามแนวทางของโรงพยาบาล",
        feedback: "ผู้ป่วยต้องผ่านการคัดกรองการกลืนโดยผู้ที่ผ่านการฝึกด้วยเครื่องมือที่หน่วยงานกำหนด ก่อนให้น้ำ อาหาร หรือยาทางปาก"
      },
      {
        id: "discussion",
        prompt: "เมื่อสงสัยว่าผู้ป่วยอาจเข้าเกณฑ์การรักษาเพื่อเปิดหลอดเลือด พยาบาลควรทำอย่างไร?",
        options: ["รอให้อาการคงที่ก่อนประสานทีม", "ประสานทีมโรคหลอดเลือดสมองทันที พร้อมรายงานเวลาที่ทราบว่าปกติครั้งสุดท้ายและผลการประเมิน", "รอให้พบรอยขาดเลือดชัดเจนบน CT ก่อนรายงาน", "พิจารณาความเหมาะสมจากเวลาเพียงอย่างเดียว"],
        correctAnswer: "ประสานทีมโรคหลอดเลือดสมองทันที พร้อมรายงานเวลาที่ทราบว่าปกติครั้งสุดท้ายและผลการประเมิน",
        feedback: "ทีมโรคหลอดเลือดสมองประเมินความเหมาะสมของการให้ยาละลายลิ่มเลือดทางหลอดเลือดดำหรือการนำลิ่มเลือดออกผ่านสายสวน โดยพิจารณาข้อมูลทางคลินิก ภาพสมอง และแนวทางของหน่วยงาน"
      }
    ],
    feedbackSummary:
      "The localization is supported by right face/arm greater than leg weakness and language impairment. Nursing priorities include rapid escalation, monitoring, swallow safety, communication support, and protocol-based preparation.",
    alternativeConsiderations: [
      "Seizure with postictal deficit can mimic stroke in some contexts.",
      "Hypoglycemia should be excluded early.",
      "Large subcortical lesions can overlap with cortical-looking motor patterns, but aphasia supports dominant network involvement."
    ],
    nursingPriorities: [
      "Activate/continue local stroke pathway.",
      "Keep NPO until dysphagia screen is completed per protocol.",
      "Monitor neurological status, BP, glucose, oxygenation, and aspiration risk.",
      "Use aphasia-friendly communication: simple phrases, yes/no options, and enough response time."
    ],
    reviewRequired: true
  },
  {
    id: "case-right-mca-neglect",
    title: "Case 02: ชนของด้านซ้ายและไม่สนใจแขนซ้าย",
    ageRange: "อายุประมาณ 70-80 ปี",
    chiefComplaint: "ล้มตอนลุกเดิน ญาติสังเกตว่าไม่มองด้านซ้าย",
    lastKnownWell: "ประมาณ 3 ชั่วโมง ก่อนมาถึง",
    presentingSymptoms: [
      "แขนซ้ายอ่อนแรงมากกว่าขาซ้าย",
      "ไม่ค่อยหันมองด้านซ้าย",
      "ตอบคำถามได้คล่องแต่ประเมินความรุนแรงตนเองต่ำ",
      "เสี่ยงล้มสูง"
    ],
    vitalSigns: [
      "BP ต้องติดตามต่อเนื่อง",
      "Heart rhythm irregular in this educational case",
      "Temperature normal"
    ],
    neuroFindings: [
      "Left visual/tactile inattention",
      "Left face and arm weakness",
      "Possible left field deficit",
      "No aphasia apparent"
    ],
    ctSummary:
      "Non-contrast CT: no hemorrhage in this simplified case. Vessel imaging discussion is deferred to local stroke workflow.",
    riskFactors: ["Hypertension", "Diabetes mellitus", "Possible atrial fibrillation"],
    likelyTerritory: "right-mca",
    syndrome: "Non-dominant hemisphere MCA syndrome with neglect features",
    questions: [
      {
        id: "territory",
        prompt: "การละเลยสิ่งเร้าด้านซ้ายร่วมกับใบหน้าและแขนซ้ายอ่อนแรงสัมพันธ์กับเขตหลอดเลือดใดมากที่สุด?",
        options: ["MCA ขวา", "MCA ซ้าย", "ACA ซ้าย", "PCA ซ้าย"],
        correctAnswer: "MCA ขวา",
        feedback: "การละเลยสิ่งเร้าด้านซ้ายสนับสนุนความผิดปกติของเครือข่ายความสนใจในสมองซีกขวา เมื่อพิจารณาร่วมกับการอ่อนแรงในเคสนี้จึงเข้าได้กับเขต MCA ขวา"
      },
      {
        id: "priority",
        prompt: "เมื่อผู้ป่วยละเลยสิ่งเร้าด้านซ้าย ควรดูแลความปลอดภัยขณะเคลื่อนย้ายอย่างไร?",
        options: ["ให้เดินเองเพื่อประเมินความสามารถ", "ช่วยเคลื่อนย้ายตามระดับความสามารถ ป้องกันการหกล้ม และกระตุ้นให้สำรวจด้านซ้าย", "วางสิ่งกีดขวางด้านซ้ายเพื่อฝึกการหลบหลีก", "ใช้กำลังกล้ามเนื้อเป็นเกณฑ์เดียวในการอนุญาตให้เดิน"],
        correctAnswer: "ช่วยเคลื่อนย้ายตามระดับความสามารถ ป้องกันการหกล้ม และกระตุ้นให้สำรวจด้านซ้าย",
        feedback: "ผู้ป่วยอาจไม่สังเกตสิ่งกีดขวางหรือแขนขาของตนเองด้านซ้าย จึงต้องประเมินความปลอดภัยร่วมกับความสามารถในการเคลื่อนไหว"
      }
    ],
    feedbackSummary:
      "Left neglect with left face/arm-predominant weakness fits right MCA learning pattern. Safety risks are often high because awareness of deficits may be reduced.",
    alternativeConsiderations: [
      "Visual field defect without neglect can occur in PCA or optic radiation involvement.",
      "Delirium, medication effects, or visual impairment can complicate attention testing.",
      "Subcortical extension can influence motor severity."
    ],
    nursingPriorities: [
      "Institute fall and injury prevention.",
      "Place call bell and key items safely while actively training visual scanning.",
      "Screen swallowing before oral intake.",
      "Monitor neurological changes and communicate neglect clearly at handoff."
    ],
    reviewRequired: true
  },
  {
    id: "case-cerebellar-deterioration",
    title: "Case 03: เวียนศีรษะ เดินเซ และอาเจียน",
    ageRange: "อายุประมาณ 50-65 ปี",
    chiefComplaint: "เวียนศีรษะรุนแรง เดินไม่ได้ อาเจียนซ้ำ",
    lastKnownWell: "ประมาณ 5 ชั่วโมง ก่อนมาถึง",
    presentingSymptoms: [
      "เดินเซมากแม้ไม่มีแขนขาอ่อนแรงชัดเจน",
      "คลื่นไส้อาเจียน",
      "พูดไม่ชัดเล็กน้อย",
      "ปวดศีรษะท้ายทอย"
    ],
    vitalSigns: [
      "BP elevated",
      "SpO2 acceptable",
      "Vomiting creates aspiration and hydration concern"
    ],
    neuroFindings: [
      "Marked gait ataxia",
      "Dysmetria on one side",
      "Nystagmus possible",
      "Strength relatively preserved"
    ],
    ctSummary:
      "Initial CT may be less sensitive for early posterior fossa ischemia; this is an educational caution, not a diagnostic rule.",
    riskFactors: ["Smoking history", "Hypertension", "Dyslipidemia"],
    likelyTerritory: "cerebellum",
    syndrome: "Cerebellar/posterior circulation syndrome, simplified educational scenario",
    questions: [
      {
        id: "territory",
        prompt: "จากอาการเดินเซและกะระยะการเคลื่อนไหวผิดพลาด โครงสร้างใดสัมพันธ์กับอาการมากที่สุด?",
        options: ["สมองน้อย", "ทาลามัส", "กลีบท้ายทอย", "แคปซูลภายใน"],
        correctAnswer: "สมองน้อย",
        feedback: "สมองน้อยเกี่ยวข้องกับการทรงตัวและการประสานการเคลื่อนไหว อาการทั้งสองร่วมกันจึงสนับสนุนตำแหน่งนี้ การระบุตำแหน่งจริงต้องอาศัยข้อมูลอื่นประกอบ"
      },
      {
        id: "warning",
        prompt: "ระหว่างเฝ้าระวัง การเปลี่ยนแปลงใดควรรายงานทีมรักษาทันที?",
        options: ["ระดับความรู้สึกตัวลดลงจากการประเมินครั้งก่อน", "พูดคุยโต้ตอบได้ดีขึ้น", "ทรงตัวได้ดีขึ้น", "คลื่นไส้ลดลง"],
        correctAnswer: "ระดับความรู้สึกตัวลดลงจากการประเมินครั้งก่อน",
        feedback: "ระดับความรู้สึกตัวที่ลดลงเป็นสัญญาณของการทรุดทางระบบประสาท ในกรณีสงสัยสมองน้อยขาดเลือดควรรีบแจ้งทีมรักษาเพื่อประเมินสาเหตุ รวมถึงภาวะสมองบวม"
      }
    ],
    feedbackSummary:
      "This case teaches that posterior circulation stroke may present without dramatic hemiparesis. Nursing monitoring should emphasize falls, aspiration, vomiting, and deterioration signs.",
    alternativeConsiderations: [
      "Peripheral vestibular disorders can mimic dizziness presentations.",
      "Brainstem involvement should be considered if cranial nerve, swallowing, or long-tract signs appear.",
      "Metabolic or medication causes can contribute to imbalance."
    ],
    nursingPriorities: [
      "Use assisted mobility and fall precautions.",
      "Monitor vomiting, airway protection, and hydration.",
      "Escalate worsening consciousness, severe headache, new dysphagia, or respiratory concern.",
      "Follow local posterior circulation stroke pathway."
    ],
    reviewRequired: true
  }
];
