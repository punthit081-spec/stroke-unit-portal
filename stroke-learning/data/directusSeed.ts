import { strokeCases } from "@/data/cases";
import { nihssItems } from "@/data/nihss";
import { nursingTopics } from "@/data/nursing";
import { strokeTerritories } from "@/data/strokeKnowledge";
import type {
  DirectusCaseScenario,
  DirectusIschemiaSimulation,
  DirectusMedicalReference,
  DirectusNIHSSItem,
  DirectusNursingTopic,
  DirectusReviewLog,
  DirectusReviewableFields,
  DirectusStrokeTerritory,
  MedicalModule,
  ReviewStatus
} from "@/types/content";

const LOCAL_REVIEW_DATE = "2026-05-25T00:00:00.000+07:00";
const LOCAL_REVIEWER = "local-mvp-content-review";

function directusMeta(input: {
  id: string;
  module: MedicalModule;
  titleTh: string;
  titleEn: string;
  summaryTh: string;
  summaryEn: string;
  keyFindingsTh?: string[];
  nursingConcernsTh?: string[];
  localizationPearlsTh?: string[];
  cautionNotesTh?: string[];
  referencesNeeded?: boolean;
  reviewerNote?: string;
  sortOrder: number;
  reviewStatus?: ReviewStatus;
  isPublished?: boolean;
}): DirectusReviewableFields {
  return {
    id: input.id,
    module: input.module,
    title_th: input.titleTh,
    title_en: input.titleEn,
    summary_th: input.summaryTh,
    summary_en: input.summaryEn,
    key_findings_th: input.keyFindingsTh ?? [],
    nursing_concerns_th: input.nursingConcernsTh ?? [],
    localization_pearls_th: input.localizationPearlsTh ?? [],
    caution_notes_th: input.cautionNotesTh ?? [],
    review_status: input.reviewStatus ?? "reviewed",
    references_needed: input.referencesNeeded ?? true,
    reviewer_note:
      input.reviewerNote ??
      "Local MVP seed content reviewed for cautious educational framing; clinical expert validation is still required before production clinical use.",
    last_reviewed_at: LOCAL_REVIEW_DATE,
    reviewed_by: LOCAL_REVIEWER,
    is_published: input.isPublished ?? true,
    sort_order: input.sortOrder
  };
}

export const directusStrokeTerritories: DirectusStrokeTerritory[] = strokeTerritories.map((territory, index) => ({
  ...directusMeta({
    id: territory.id,
    module: "territories",
    titleTh: territory.titleThai,
    titleEn: territory.titleEnglish,
    summaryTh: territory.summary,
    summaryEn: territory.summary,
    keyFindingsTh: territory.commonFindings.map(
      (finding) => `${finding.labelThai} (${finding.labelEnglish}): ${finding.description}`
    ),
    nursingConcernsTh: territory.nursingConcerns,
    localizationPearlsTh: territory.localizationPearls,
    cautionNotesTh: territory.cautionNotes,
    referencesNeeded: territory.reviewRequired,
    sortOrder: index + 1
  }),
  collection: "stroke_territories",
  territory_key: territory.id,
  short_label: territory.shortLabel,
  territory_group: territory.territory,
  findings: territory.commonFindings,
  color: territory.color,
  accent_color: territory.accentColor
}));

export const directusNIHSSItems: DirectusNIHSSItem[] = nihssItems.map((item) => ({
  ...directusMeta({
    id: item.id,
    module: "nihss",
    titleTh: item.titleThai,
    titleEn: item.titleEnglish,
    summaryTh: item.purpose,
    summaryEn: item.purpose,
    keyFindingsTh: item.commonMistakes,
    localizationPearlsTh: [item.localizationRelevance],
    cautionNotesTh: item.cautionNotes,
    referencesNeeded: item.reviewRequired,
    sortOrder: item.order
  }),
  collection: "nihss_items",
  item_order: item.order,
  common_mistakes_th: item.commonMistakes,
  localization_relevance_th: item.localizationRelevance
}));

export const directusNursingTopics: DirectusNursingTopic[] = nursingTopics.map((topic, index) => ({
  ...directusMeta({
    id: topic.id,
    module: "nursing",
    titleTh: topic.titleThai,
    titleEn: topic.titleEnglish,
    summaryTh: topic.keyPoint,
    summaryEn: topic.whyItMatters,
    keyFindingsTh: [topic.bedsideConcern, ...topic.warningSigns],
    nursingConcernsTh: [topic.keyPoint, topic.bedsideConcern],
    cautionNotesTh: [topic.localProtocolNote],
    referencesNeeded: topic.reviewRequired,
    sortOrder: index + 1
  }),
  collection: "nursing_topics",
  category: topic.category,
  key_point_th: topic.keyPoint,
  why_it_matters_th: topic.whyItMatters,
  bedside_concern_th: topic.bedsideConcern,
  warning_signs_th: topic.warningSigns,
  local_protocol_note_th: topic.localProtocolNote
}));

export const directusCaseScenarios: DirectusCaseScenario[] = strokeCases.map((strokeCase, index) => ({
  ...directusMeta({
    id: strokeCase.id,
    module: "cases",
    titleTh: strokeCase.title,
    titleEn: strokeCase.title,
    summaryTh: strokeCase.chiefComplaint,
    summaryEn: strokeCase.feedbackSummary,
    keyFindingsTh: [...strokeCase.presentingSymptoms, ...strokeCase.neuroFindings],
    nursingConcernsTh: strokeCase.nursingPriorities,
    localizationPearlsTh: strokeCase.alternativeConsiderations,
    cautionNotesTh: [
      "Fictional educational case only. Not a substitute for physician judgment or local stroke protocol.",
      strokeCase.ctSummary
    ],
    referencesNeeded: strokeCase.reviewRequired,
    sortOrder: index + 1
  }),
  collection: "case_scenarios",
  age_range_th: strokeCase.ageRange,
  chief_complaint_th: strokeCase.chiefComplaint,
  last_known_well_th: strokeCase.lastKnownWell,
  presenting_symptoms_th: strokeCase.presentingSymptoms,
  vital_signs_th: strokeCase.vitalSigns,
  neuro_findings_th: strokeCase.neuroFindings,
  ct_summary_th: strokeCase.ctSummary,
  risk_factors_th: strokeCase.riskFactors,
  likely_territory: strokeCase.likelyTerritory,
  syndrome_th: strokeCase.syndrome,
  questions: strokeCase.questions,
  feedback_summary_th: strokeCase.feedbackSummary,
  alternative_considerations_th: strokeCase.alternativeConsiderations
}));

export const directusIschemiaSimulations: DirectusIschemiaSimulation[] = [
  {
    ...directusMeta({
      id: "ischemia-no-reperfusion",
      module: "simulator",
      titleTh: "ไม่มีการเปิดหลอดเลือดกลับคืน",
      titleEn: "No reperfusion",
      summaryTh: "แบบจำลองการขยายของ infarct core และการลดลงของ penumbra เมื่อเวลาผ่านไป",
      summaryEn: "Educational model of core expansion and penumbra reduction over time without reperfusion.",
      keyFindingsTh: ["Hypoperfusion", "Penumbra", "Infarct core"],
      cautionNotesTh: ["This does not predict real patient outcome."],
      sortOrder: 1
    }),
    collection: "ischemia_simulations",
    mode: "none",
    model_limitations_th: ["ไม่ใช่แบบจำลองทางสรีรวิทยาที่ใช้ทำนายผู้ป่วยจริง"],
    teaching_notes_th: ["ใช้เพื่ออธิบายแนวคิด core และ penumbra แบบ simplified"]
  },
  {
    ...directusMeta({
      id: "ischemia-early-reperfusion",
      module: "simulator",
      titleTh: "เปิดหลอดเลือดกลับคืนเร็ว",
      titleEn: "Early reperfusion",
      summaryTh: "แบบจำลองแสดง recovery zone เมื่อ reperfusion เกิดเร็วในเชิงการเรียนรู้",
      summaryEn: "Educational model showing a recovery zone when reperfusion occurs early.",
      keyFindingsTh: ["Penumbra rescue", "Recovery zone", "Smaller simplified core"],
      cautionNotesTh: ["Eligibility and timing must follow local stroke protocol and specialist decision-making."],
      sortOrder: 2
    }),
    collection: "ischemia_simulations",
    mode: "early",
    model_limitations_th: ["ไม่สามารถใช้ตัดสินใจ treatment eligibility"],
    teaching_notes_th: ["เน้นให้ผู้เรียนเข้าใจ why time matters โดยไม่อ้างผลลัพธ์เฉพาะราย"]
  },
  {
    ...directusMeta({
      id: "ischemia-delayed-reperfusion",
      module: "simulator",
      titleTh: "เปิดหลอดเลือดกลับคืนช้า",
      titleEn: "Delayed reperfusion",
      summaryTh: "แบบจำลองแสดง partial recovery zone เมื่อ reperfusion เกิดช้ากว่า",
      summaryEn: "Educational model showing partial recovery when reperfusion occurs later.",
      keyFindingsTh: ["Larger core", "Reduced penumbra", "Partial recovery zone"],
      cautionNotesTh: ["This is a teaching metaphor, not a real clinical prediction model."],
      sortOrder: 3
    }),
    collection: "ischemia_simulations",
    mode: "delayed",
    model_limitations_th: ["ไม่แทน imaging, perfusion software, หรือ decision support"],
    teaching_notes_th: ["ใช้ประกอบการอธิบาย core expansion และ time-sensitive escalation"]
  }
];

export const directusMedicalReferences: DirectusMedicalReference[] = [
  {
    ...directusMeta({
      id: "ref-cdc-stroke-signs",
      module: "references",
      titleTh: "สัญญาณเตือนโรคหลอดเลือดสมอง",
      titleEn: "CDC Stroke Signs and Symptoms",
      summaryTh: "แหล่งอ้างอิง public health สำหรับ FAST และการตอบสนองฉุกเฉิน",
      summaryEn: "Public health reference for FAST warning signs and emergency response.",
      sortOrder: 1,
      referencesNeeded: false,
      reviewerNote: "Reference seed for future Directus relationship mapping."
    }),
    collection: "medical_references",
    source_name: "CDC",
    url: "https://www.cdc.gov/stroke/signs-symptoms/",
    citation_note: "Use for general public warning-sign framing, not local clinical protocol.",
    related_collections: ["case_scenarios", "nursing_topics"]
  },
  {
    ...directusMeta({
      id: "ref-aha-ais-guideline",
      module: "references",
      titleTh: "แนวทาง acute ischemic stroke",
      titleEn: "AHA/ASA Acute Ischemic Stroke Guideline Summary",
      summaryTh: "แหล่งอ้างอิงสำหรับกรอบคิด acute ischemic stroke และ protocol-dependent care",
      summaryEn: "Reference anchor for acute ischemic stroke guideline framing.",
      sortOrder: 2,
      referencesNeeded: false,
      reviewerNote: "Reference seed for protocol-sensitive content review."
    }),
    collection: "medical_references",
    source_name: "American Heart Association",
    url: "https://professional.heart.org/en/science-news/2026-guideline-for-the-early-management-of-patients-with-acute-ischemic-stroke/top-things-to-know",
    citation_note: "Use with local protocol validation before publishing treatment-adjacent copy.",
    related_collections: ["stroke_territories", "case_scenarios", "nursing_topics", "ischemia_simulations"]
  },
  {
    ...directusMeta({
      id: "ref-ninds-nihss",
      module: "references",
      titleTh: "NIH Stroke Scale",
      titleEn: "NINDS NIH Stroke Scale",
      summaryTh: "แหล่งอ้างอิง NIHSS overview สำหรับการทบทวน ไม่แทน official certification",
      summaryEn: "Reference anchor for NIHSS overview and certification boundary.",
      sortOrder: 3,
      referencesNeeded: false,
      reviewerNote: "Reference seed for NIHSS learning module."
    }),
    collection: "medical_references",
    source_name: "NINDS",
    url: "https://www.ninds.nih.gov/health-information/stroke/assess-and-treat/nih-stroke-scale",
    citation_note: "Use to preserve the boundary between education and formal NIHSS certification.",
    related_collections: ["nihss_items"]
  },
  {
    ...directusMeta({
      id: "ref-local-protocol-placeholder-draft",
      module: "references",
      titleTh: "Local protocol reference placeholder",
      titleEn: "Local protocol reference placeholder",
      summaryTh: "Draft placeholder for a future hospital-approved stroke protocol reference.",
      summaryEn: "Draft placeholder for a future hospital-approved stroke protocol reference.",
      sortOrder: 99,
      referencesNeeded: true,
      reviewStatus: "draft",
      isPublished: false,
      reviewerNote: "Draft seed record added so the review dashboard can test pending-state filtering."
    }),
    collection: "medical_references",
    source_name: "Local hospital protocol",
    url: "",
    citation_note: "Replace with an approved local protocol source before publishing.",
    related_collections: ["nursing_topics", "case_scenarios"]
  }
];

export const directusReviewLogs: DirectusReviewLog[] = [
  {
    ...directusMeta({
      id: "review-local-mvp-2026-05-25",
      module: "review",
      titleTh: "Local MVP content review",
      titleEn: "Local MVP content review",
      summaryTh: "ตรวจทานคำอธิบายให้เป็นเชิงการศึกษาและระบุ expert review flags",
      summaryEn: "Reviewed local seed content for educational framing and expert-review flags.",
      sortOrder: 1,
      referencesNeeded: false,
      reviewerNote: "Not a substitute for neurologist, stroke nurse educator, pharmacist, or hospital protocol committee review."
    }),
    collection: "review_logs",
    content_collection: "stroke_territories",
    content_id: "all-local-seed-records",
    reviewer_role: "senior-engineering-medical-safety-review",
    decision: "reviewed"
  },
  {
    ...directusMeta({
      id: "review-retired-draft-example",
      module: "review",
      titleTh: "Archived review workflow example",
      titleEn: "Archived review workflow example",
      summaryTh: "Archived local seed record used to verify needs-revision filtering in the review dashboard.",
      summaryEn: "Archived local seed record used to verify needs-revision filtering in the review dashboard.",
      sortOrder: 99,
      referencesNeeded: true,
      reviewStatus: "archived",
      isPublished: false,
      reviewerNote: "Archived seed record added only to exercise review workflow states."
    }),
    collection: "review_logs",
    content_collection: "medical_references",
    content_id: "ref-local-protocol-placeholder-draft",
    reviewer_role: "content-governance-test",
    decision: "archived"
  }
];
