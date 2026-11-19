import type { NursingTopic } from "@/types/stroke";

export const nursingTopics: NursingTopic[] = [
  {
    id: "neuro-monitoring",
    category: "assessment",
    titleThai: "การติดตามอาการทางระบบประสาท",
    titleEnglish: "Neurological Monitoring",
    keyPoint: "ประเมินและบันทึก neuro signs อย่างเป็นระบบตามความถี่ใน local stroke protocol",
    whyItMatters:
      "Early deterioration may reflect infarct progression, hemorrhagic transformation, edema, seizure, metabolic issue, or other complications.",
    bedsideConcern:
      "Use consistent language for strength, speech, gaze, visual field, neglect, level of consciousness, and new symptoms.",
    warningSigns: [
      "ซึมลงหรือสับสนมากขึ้น",
      "แขนขาอ่อนแรงเพิ่มขึ้น",
      "ปวดศีรษะรุนแรงหรืออาเจียนซ้ำ",
      "พูดแย่ลง กลืนลำบากใหม่ หรือหายใจผิดปกติ"
    ],
    localProtocolNote: "Frequency and escalation thresholds must follow local stroke unit policy.",
    reviewRequired: true
  },
  {
    id: "dysphagia",
    category: "airway",
    titleThai: "คัดกรองการกลืน",
    titleEnglish: "Dysphagia Screening",
    keyPoint: "ก่อนให้น้ำ อาหาร หรือยาทางปาก ผู้ป่วยต้องผ่านการคัดกรองการกลืนโดยผู้ที่ผ่านการฝึก ตามแนวทางของโรงพยาบาล",
    whyItMatters:
      "Stroke can impair swallowing and airway protection, increasing aspiration and pneumonia risk.",
    bedsideConcern:
      "Watch for wet voice, coughing, drooling, weak cough, reduced alertness, or cranial nerve/bulbar signs.",
    warningSigns: ["สำลัก", "เสียงเปียกหลังกลืน", "น้ำลายไหล", "SpO2 ลดร่วมกับการกินหรือกลืน"],
    localProtocolNote: "Use the validated screening tool approved by the hospital.",
    reviewRequired: true
  },
  {
    id: "aspiration",
    category: "airway",
    titleThai: "ป้องกันการสำลัก",
    titleEnglish: "Aspiration Precaution",
    keyPoint: "จัดท่าและดูแล airway safety โดยเฉพาะในผู้ป่วยซึม กลืนลำบาก หรืออาเจียน",
    whyItMatters:
      "Aspiration can worsen oxygenation and cause preventable complications during acute stroke care.",
    bedsideConcern:
      "Coordinate with speech/swallow team when available and follow diet recommendations precisely.",
    warningSigns: ["ไอหลังกลืน", "หายใจเหนื่อย", "ไข้หรือเสมหะเพิ่ม", "เสียงเปลี่ยนหลังรับประทาน"],
    localProtocolNote: "Diet texture and feeding plans must follow local assessment and orders.",
    reviewRequired: false
  },
  {
    id: "bp-monitoring",
    category: "hemodynamic",
    titleThai: "ติดตามความดันโลหิต",
    titleEnglish: "Blood Pressure Monitoring",
    keyPoint: "ติดตาม BP ตาม stroke pathway และรายงานค่าที่เกินเกณฑ์ของ local protocol",
    whyItMatters:
      "Blood pressure management differs by stroke subtype, reperfusion consideration, and clinical context.",
    bedsideConcern:
      "Avoid educational shortcuts such as one-size-fits-all BP targets; use protocol-based thresholds.",
    warningSigns: ["BP สูงหรือต่ำกว่าช่วงที่ protocol กำหนด", "อาการแย่ลงร่วมกับ BP change", "เจ็บหน้าอกหรือหอบเหนื่อย"],
    localProtocolNote: "Exact BP targets and medication decisions require local protocol and physician orders.",
    reviewRequired: true
  },
  {
    id: "post-thrombolysis",
    category: "postProcedure",
    titleThai: "เฝ้าระวังหลังให้ยาละลายลิ่มเลือด",
    titleEnglish: "Post-Thrombolysis Observation",
    keyPoint: "ติดตาม neuro signs, BP, bleeding signs, and protocol restrictions after thrombolysis",
    whyItMatters:
      "Bleeding risk and neurological change require time-sensitive recognition and escalation.",
    bedsideConcern:
      "Avoid invasive procedures, antithrombotic timing, and oral intake decisions unless aligned with orders and protocol.",
    warningSigns: ["ปวดศีรษะรุนแรง", "ซึมลง", "อาเจียน", "เลือดออกผิดปกติ", "อ่อนแรงเพิ่ม"],
    localProtocolNote: "All post-thrombolysis details must be verified against the hospital protocol.",
    reviewRequired: true
  },
  {
    id: "post-evt",
    category: "postProcedure",
    titleThai: "เฝ้าระวังหลังทำ EVT",
    titleEnglish: "Post-Endovascular Therapy Monitoring",
    keyPoint: "ติดตาม neuro signs, puncture site, limb circulation, BP, and reperfusion-related concerns",
    whyItMatters:
      "Post-procedure patients require monitoring for neurological deterioration, access-site complications, and hemodynamic issues.",
    bedsideConcern:
      "Check groin/radial site, distal pulse, limb color, pain, swelling, and ordered positioning limits.",
    warningSigns: ["hematoma โตขึ้น", "ปลายเท้าซีดหรือเย็น", "ปวดมากผิดปกติ", "neuro signs แย่ลง"],
    localProtocolNote: "Access-site checks and activity restrictions vary by procedural protocol.",
    reviewRequired: true
  },
  {
    id: "fall-prevention",
    category: "mobility",
    titleThai: "ป้องกันการพลัดตกหกล้ม",
    titleEnglish: "Fall Prevention",
    keyPoint: "ถือว่าผู้ป่วย stroke ระยะเฉียบพลันมีความเสี่ยงล้มจนกว่าจะประเมิน mobility และ cognition ครบ",
    whyItMatters:
      "Weakness, neglect, visual field deficit, ataxia, dizziness, and impulsivity can combine into high fall risk.",
    bedsideConcern:
      "Use assisted transfers, low bed, call bell access, footwear, toileting plan, and clear handoff.",
    warningSigns: ["ลุกเองโดยไม่เรียก", "ไม่รับรู้แขนขาอ่อนแรง", "เดินเซ", "มองไม่เห็นหรือไม่สนใจด้านหนึ่ง"],
    localProtocolNote: "Apply hospital fall-risk policy and rehabilitation recommendations.",
    reviewRequired: false
  },
  {
    id: "dvt-prevention",
    category: "mobility",
    titleThai: "ป้องกันลิ่มเลือดดำ",
    titleEnglish: "DVT Prevention",
    keyPoint: "สนับสนุน early mobilization and DVT prevention measures according to orders and protocol",
    whyItMatters:
      "Immobility after stroke increases venous thromboembolism risk.",
    bedsideConcern:
      "Monitor limb swelling, pain, mobility tolerance, and device use if ordered.",
    warningSigns: ["ขาบวมข้างเดียว", "ปวดน่อง", "หอบเหนื่อยเฉียบพลัน", "เจ็บหน้าอก"],
    localProtocolNote: "Medication and mechanical prophylaxis decisions are protocol/order dependent.",
    reviewRequired: true
  },
  {
    id: "skin-positioning",
    category: "mobility",
    titleThai: "ดูแลผิวหนังและจัดท่า",
    titleEnglish: "Skin Care and Positioning",
    keyPoint: "ป้องกัน pressure injury, shoulder pain, edema, and unsafe limb positioning",
    whyItMatters:
      "Weakness and sensory loss reduce protective movement and increase injury risk.",
    bedsideConcern:
      "Support hemiplegic shoulder, protect insensate limbs, reposition, and inspect skin regularly.",
    warningSigns: ["ปวดไหล่", "บวมมือ", "รอยแดงกดไม่จาง", "แขนขาถูกกดทับโดยไม่รู้ตัว"],
    localProtocolNote: "Positioning should align with rehab and nursing standards used locally.",
    reviewRequired: false
  },
  {
    id: "rehab",
    category: "rehab",
    titleThai: "ประสานงานฟื้นฟูเร็ว",
    titleEnglish: "Early Rehabilitation Coordination",
    keyPoint: "เริ่มประเมิน functional needs และประสาน PT/OT/ST เมื่อเหมาะสม",
    whyItMatters:
      "Early coordinated rehabilitation planning supports mobility, communication, swallowing, ADL, and discharge readiness.",
    bedsideConcern:
      "Document baseline function, home support, barriers, communication needs, and safe mobility level.",
    warningSigns: ["fatigue มาก", "orthostatic symptoms", "new pain", "swallowing or communication barriers missed"],
    localProtocolNote: "Timing depends on medical stability and local workflow.",
    reviewRequired: false
  },
  {
    id: "family-education",
    category: "education",
    titleThai: "ให้ความรู้ผู้ป่วยและครอบครัว",
    titleEnglish: "Patient and Family Education",
    keyPoint: "ให้ข้อมูลแบบเข้าใจง่ายเกี่ยวกับอาการ warning signs, safety, swallowing, medication, and follow-up",
    whyItMatters:
      "Families often detect changes first and support adherence, safe feeding, and rehabilitation at home.",
    bedsideConcern:
      "Tailor teaching for aphasia, neglect, cognition, health literacy, and caregiver readiness.",
    warningSigns: ["FAST symptoms ใหม่", "กลืนลำบาก", "ซึมลง", "ปวดศีรษะรุนแรง", "หายใจลำบาก"],
    localProtocolNote: "Discharge education must use hospital-approved materials when available.",
    reviewRequired: true
  },
  {
    id: "escalation",
    category: "escalation",
    titleThai: "สัญญาณที่ต้องรีบแจ้งทีม",
    titleEnglish: "Escalation Warning Signs",
    keyPoint: "Escalate sudden or progressive neurological, airway, bleeding, or hemodynamic deterioration",
    whyItMatters:
      "Time-sensitive complications can occur during acute stroke observation and after reperfusion therapies.",
    bedsideConcern:
      "Use structured escalation: what changed, when it started, current vitals, neuro findings, glucose, airway status, and relevant procedure/medication history.",
    warningSigns: [
      "new weakness, aphasia, neglect, gaze change, or seizure",
      "decreased consciousness",
      "new dysphagia, wet voice, aspiration, or respiratory distress",
      "severe headache, repeated vomiting, or bleeding signs"
    ],
    localProtocolNote: "Escalation pathway and emergency response activation must follow local policy.",
    reviewRequired: true
  }
];
