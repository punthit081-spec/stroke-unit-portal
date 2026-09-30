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
        prompt: "ตำแหน่งหลอดเลือดที่เข้ากับภาพรวมมากที่สุดคือข้อใด?",
        options: ["Left MCA", "Right MCA", "ACA", "Cerebellum"],
        correctAnswer: "Left MCA",
        feedback:
          "Right face/arm-predominant weakness plus aphasia fits a dominant hemisphere MCA pattern. Exact localization still depends on complete examination and imaging."
      },
      {
        id: "swallow",
        prompt: "ควรให้รับประทานน้ำหรืออาหารทันทีหรือไม่?",
        options: ["ได้ ถ้าคนไข้รู้สึกตัว", "ยังไม่ควร ต้อง dysphagia screen ตาม protocol", "ได้เฉพาะน้ำ", "ไม่เกี่ยวกับ stroke"],
        correctAnswer: "ยังไม่ควร ต้อง dysphagia screen ตาม protocol",
        feedback:
          "Dysphagia screening is a core nursing safety step after suspected stroke before oral intake, following local protocol."
      },
      {
        id: "discussion",
        prompt: "rtPA/EVT ควรถูกมองอย่างไรในกรณีนี้?",
        options: [
          "ตัดสินใจโดยพยาบาลจากอาการอย่างเดียว",
          "เป็นประเด็นเร่งด่วนสำหรับทีม stroke พิจารณาตาม protocol",
          "ไม่ต้องแจ้งแพทย์ถ้า CT ไม่มีเลือดออก",
          "ทำได้เสมอถ้ามาถึงเร็ว"
        ],
        correctAnswer: "เป็นประเด็นเร่งด่วนสำหรับทีม stroke พิจารณาตาม protocol",
        feedback:
          "This module can teach recognition and escalation, but eligibility for reperfusion therapy requires physician/team decision-making and local protocol."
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
        prompt: "อาการ neglect ด้านซ้ายชี้ไปที่ระบบใดมากที่สุด?",
        options: ["Right MCA", "Left MCA", "PCA only", "Internal capsule only"],
        correctAnswer: "Right MCA",
        feedback:
          "Left neglect commonly supports right hemisphere cortical network involvement, often taught with right MCA territory."
      },
      {
        id: "priority",
        prompt: "ข้อใดเป็น nursing priority ที่เหมาะสม?",
        options: [
          "ให้เดินเองเพื่อดูสมรรถภาพ",
          "จัด fall precaution และ cue scanning ด้านซ้าย",
          "งดการประเมิน swallowing เพราะพูดได้",
          "ไม่ต้องประเมิน visual field"
        ],
        correctAnswer: "จัด fall precaution และ cue scanning ด้านซ้าย",
        feedback:
          "Neglect and possible visual field deficit make falls, limb injury, and missed objects clinically important."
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
        prompt: "ตำแหน่งที่ควรระวังจากอาการเดินเซ อาเจียน และ dysmetria คือข้อใด?",
        options: ["Cerebellum", "ACA", "Left MCA", "Basal ganglia only"],
        correctAnswer: "Cerebellum",
        feedback:
          "Severe ataxia, dysmetria, vertigo, and vomiting can fit cerebellar/posterior circulation involvement."
      },
      {
        id: "warning",
        prompt: "warning sign สำคัญที่ต้อง escalate คือข้อใด?",
        options: [
          "อยากนอนมากขึ้น ซึมลง หรืออาเจียนมากขึ้น",
          "พูดคุยได้ดีขึ้น",
          "เดินได้มั่นคงขึ้น",
          "คลื่นไส้ลดลง"
        ],
        correctAnswer: "อยากนอนมากขึ้น ซึมลง หรืออาเจียนมากขึ้น",
        feedback:
          "Large cerebellar infarcts can swell in the posterior fossa; worsening consciousness, headache, vomiting, or cranial nerve findings need urgent escalation."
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
