import type { NIHSSItem } from "@/types/stroke";

export const nihssItems: NIHSSItem[] = [
  {
    id: "loc",
    order: 1,
    titleThai: "ระดับความรู้สึกตัว",
    titleEnglish: "Level of Consciousness",
    purpose: "ประเมินความตื่นตัวและการตอบสนองโดยรวมก่อนลงรายละเอียดระบบประสาทอื่น ๆ",
    commonMistakes: [
      "ให้คะแนนจากความง่วงอย่างเดียวโดยไม่ดูการกระตุ้นที่เหมาะสม",
      "ไม่บันทึกปัจจัยรบกวน เช่น ยา sedation หรือ metabolic issue"
    ],
    localizationRelevance:
      "Reduced consciousness may suggest large hemispheric stroke, brainstem involvement, seizure, metabolic issue, or other systemic causes; it is not localizing by itself.",
    cautionNotes: ["This module does not replace official NIHSS certification."],
    reviewRequired: false
  },
  {
    id: "loc-questions",
    order: 2,
    titleThai: "คำถาม LOC",
    titleEnglish: "LOC Questions",
    purpose: "ประเมิน orientation อย่างง่าย โดยดูคำตอบตามเกณฑ์มาตรฐานของ NIHSS",
    commonMistakes: [
      "ช่วยใบ้คำตอบมากเกินไป",
      "ตีความ aphasia เป็น confusion โดยไม่แยกปัญหาภาษา"
    ],
    localizationRelevance:
      "Abnormal answers may reflect aphasia, impaired attention, reduced consciousness, or cognitive disturbance.",
    cautionNotes: ["Use the official NIHSS instructions for exact scoring."],
    reviewRequired: false
  },
  {
    id: "loc-commands",
    order: 3,
    titleThai: "คำสั่ง LOC",
    titleEnglish: "LOC Commands",
    purpose: "ประเมินการเข้าใจและทำตามคำสั่งง่าย ๆ",
    commonMistakes: [
      "สาธิตคำสั่งจนกลายเป็น cue",
      "ไม่แยก limb weakness ออกจาก comprehension"
    ],
    localizationRelevance:
      "Difficulty can arise from aphasia, neglect, apraxia, impaired attention, or motor deficit.",
    cautionNotes: ["Follow official scoring wording for certification-level use."],
    reviewRequired: false
  },
  {
    id: "gaze",
    order: 4,
    titleThai: "การกลอกตา",
    titleEnglish: "Best Gaze",
    purpose: "ประเมิน conjugate gaze และ gaze preference",
    commonMistakes: [
      "ไม่แยก gaze preference จาก visual neglect",
      "ลืมประเมินข้อจำกัดจาก eye disease เดิม"
    ],
    localizationRelevance:
      "Gaze preference can appear in large hemispheric strokes or brainstem eye movement pathway involvement.",
    cautionNotes: ["Eye movement findings need careful clinical context."],
    reviewRequired: true
  },
  {
    id: "visual",
    order: 5,
    titleThai: "ลานสายตา",
    titleEnglish: "Visual Fields",
    purpose: "คัดกรอง visual field defect เช่น homonymous hemianopia",
    commonMistakes: [
      "ตรวจเร็วเกินไปจนพลาด field cut",
      "สับสนระหว่าง visual field defect กับ neglect"
    ],
    localizationRelevance:
      "Visual field defects can suggest optic radiation, occipital, PCA, or large MCA involvement.",
    cautionNotes: ["Formal visual field testing may be needed later."],
    reviewRequired: false
  },
  {
    id: "facial-palsy",
    order: 6,
    titleThai: "กล้ามเนื้อใบหน้า",
    titleEnglish: "Facial Palsy",
    purpose: "ประเมิน facial asymmetry และ voluntary movement",
    commonMistakes: [
      "ไม่ดูใบหน้าขณะพักและขณะขยับ",
      "ไม่บันทึก facial weakness ที่สัมพันธ์กับ dysarthria หรือ swallowing risk"
    ],
    localizationRelevance:
      "Central facial weakness often accompanies hemispheric or corticobulbar pathway lesions.",
    cautionNotes: ["Peripheral facial palsy has a different pattern and context."],
    reviewRequired: false
  },
  {
    id: "motor-arm",
    order: 7,
    titleThai: "กำลังแขน",
    titleEnglish: "Motor Arm",
    purpose: "ประเมิน drift หรือการตกของแขนตามเวลาที่กำหนด",
    commonMistakes: [
      "จับแขนผู้ป่วยค้างไว้นานเกินไปก่อนเริ่มนับ",
      "ไม่แยก pain limitation จาก true weakness"
    ],
    localizationRelevance:
      "Arm-predominant weakness is commonly emphasized in MCA localization teaching.",
    cautionNotes: ["Use official NIHSS timing and scoring rules."],
    reviewRequired: false
  },
  {
    id: "motor-leg",
    order: 8,
    titleThai: "กำลังขา",
    titleEnglish: "Motor Leg",
    purpose: "ประเมิน drift หรือการตกของขาตามเวลาที่กำหนด",
    commonMistakes: [
      "ไม่จัดท่าเริ่มต้นให้ใกล้เคียงมาตรฐาน",
      "มองข้าม leg-predominant pattern"
    ],
    localizationRelevance:
      "Leg greater than arm weakness may suggest ACA territory in simplified localization teaching.",
    cautionNotes: ["Pain, orthopedic limitation, and baseline disability can affect testing."],
    reviewRequired: false
  },
  {
    id: "ataxia",
    order: 9,
    titleThai: "การเสียการประสานงานของแขนขา",
    titleEnglish: "Limb Ataxia",
    purpose: "ประเมิน dysmetria ที่เกินกว่าความอ่อนแรง",
    commonMistakes: [
      "ให้คะแนน ataxia ทั้งที่อ่อนแรงมากจนทดสอบไม่ได้",
      "ไม่ดูทั้งแขนและขาเมื่อทำได้"
    ],
    localizationRelevance:
      "Ataxia may suggest cerebellar or brainstem pathway involvement, but can overlap with weakness and sensory loss.",
    cautionNotes: ["Posterior circulation findings require careful review."],
    reviewRequired: true
  },
  {
    id: "sensory",
    order: 10,
    titleThai: "การรับความรู้สึก",
    titleEnglish: "Sensory",
    purpose: "ประเมิน sensory loss หรือ altered pinprick/light touch according to local teaching setup",
    commonMistakes: [
      "ถามนำจนคำตอบไม่ชัด",
      "ไม่แยก neglect จาก sensory loss"
    ],
    localizationRelevance:
      "Sensory loss can reflect cortical, thalamic, brainstem, or peripheral processes depending on pattern.",
    cautionNotes: ["Use local equipment and official NIHSS guidance."],
    reviewRequired: false
  },
  {
    id: "language",
    order: 11,
    titleThai: "ภาษา",
    titleEnglish: "Best Language",
    purpose: "ประเมิน comprehension, naming, repetition, and expressive language using NIHSS materials",
    commonMistakes: [
      "เรียก dysarthria ว่า aphasia",
      "ไม่ให้เวลาเพียงพอกับผู้ป่วยที่มี expressive difficulty"
    ],
    localizationRelevance:
      "Aphasia supports dominant hemisphere language network involvement, commonly left MCA in standard teaching.",
    cautionNotes: ["Use official picture/cards for certification-level assessment."],
    reviewRequired: false
  },
  {
    id: "dysarthria",
    order: 12,
    titleThai: "พูดไม่ชัด",
    titleEnglish: "Dysarthria",
    purpose: "ประเมิน articulation clarity without confusing it with language formulation",
    commonMistakes: [
      "สับสน dysarthria กับ aphasia",
      "ไม่พิจารณา denture, intubation, or baseline speech"
    ],
    localizationRelevance:
      "Dysarthria may occur in cortical, subcortical, brainstem, or cerebellar strokes and is not highly specific alone.",
    cautionNotes: ["Document factors that limit assessment."],
    reviewRequired: false
  },
  {
    id: "extinction",
    order: 13,
    titleThai: "ละเลย/ไม่สนใจสิ่งกระตุ้น",
    titleEnglish: "Extinction and Inattention",
    purpose: "ประเมิน neglect หรือ extinction ต่อ visual, tactile, or other simultaneous stimuli",
    commonMistakes: [
      "สรุปว่าไม่มี neglect เพราะผู้ป่วยตอบคำถามได้ดี",
      "ไม่ทดสอบ simultaneous stimulation เมื่อเหมาะสม"
    ],
    localizationRelevance:
      "Neglect commonly supports right hemisphere cortical network involvement in stroke localization teaching.",
    cautionNotes: ["Neglect testing can be affected by vision, attention, language, and cooperation."],
    reviewRequired: true
  }
];
