import type {
  DirectusCaseScenario,
  DirectusIschemiaSimulation,
  DirectusMedicalReference,
  DirectusMedicalContentRecord,
  DirectusNIHSSItem,
  DirectusNursingTopic,
  DirectusReviewLog,
  DirectusStrokeTerritory,
  ReviewStatus
} from "@/types/content";
import type { NormalizedMedicalContentItem, ReviewDashboardModule, ReviewDashboardStatus } from "@/types/medicalContent";
import type {
  IschemiaSimulation,
  MedicalReference,
  NIHSSItem,
  NursingTopic,
  ReperfusionMode,
  ReviewLog,
  StrokeCase,
  StrokeTerritory
} from "@/types/stroke";

function needsExpertReview(record: { references_needed: boolean; review_status: string }) {
  return record.references_needed || record.review_status !== "expert_reviewed";
}

const dashboardModuleByCollection: Record<DirectusMedicalContentRecord["collection"], ReviewDashboardModule> = {
  stroke_territories: "territories",
  nihss_items: "nihss",
  nursing_topics: "nursing",
  case_scenarios: "cases",
  ischemia_simulations: "simulator",
  medical_references: "references",
  review_logs: "review_logs"
};

export function mapReviewStatus(input: {
  review_status: ReviewStatus;
  references_needed: boolean;
  is_published: boolean;
}): ReviewDashboardStatus {
  if (input.review_status === "archived") {
    return "needs_revision";
  }

  if (input.review_status === "draft") {
    return "pending";
  }

  if (input.review_status === "needs_review") {
    return "uncertain";
  }

  if (!input.is_published) {
    return "pending";
  }

  if (input.references_needed) {
    return "uncertain";
  }

  return "reviewed";
}

export function mapTerritoryRecord(record: DirectusStrokeTerritory): StrokeTerritory {
  return {
    id: record.territory_key,
    titleThai: record.title_th,
    titleEnglish: record.title_en,
    shortLabel: record.short_label,
    territory: record.territory_group,
    summary: record.summary_th || record.summary_en,
    commonFindings: record.findings,
    nursingConcerns: record.nursing_concerns_th,
    localizationPearls: record.localization_pearls_th,
    cautionNotes: record.caution_notes_th,
    reviewRequired: needsExpertReview(record),
    color: record.color,
    accentColor: record.accent_color
  };
}

export function mapNIHSSRecord(record: DirectusNIHSSItem): NIHSSItem {
  return {
    id: record.id,
    order: record.item_order,
    titleThai: record.title_th,
    titleEnglish: record.title_en,
    purpose: record.summary_th || record.summary_en,
    commonMistakes: record.common_mistakes_th,
    localizationRelevance: record.localization_relevance_th,
    cautionNotes: record.caution_notes_th,
    reviewRequired: needsExpertReview(record)
  };
}

export function mapNursingRecord(record: DirectusNursingTopic): NursingTopic {
  return {
    id: record.id,
    category: record.category,
    titleThai: record.title_th,
    titleEnglish: record.title_en,
    keyPoint: record.key_point_th,
    whyItMatters: record.why_it_matters_th,
    bedsideConcern: record.bedside_concern_th,
    warningSigns: record.warning_signs_th,
    localProtocolNote: record.local_protocol_note_th,
    reviewRequired: needsExpertReview(record)
  };
}

export function mapCaseRecord(record: DirectusCaseScenario): StrokeCase {
  return {
    id: record.id,
    title: record.title_th,
    ageRange: record.age_range_th,
    chiefComplaint: record.chief_complaint_th,
    lastKnownWell: record.last_known_well_th,
    presentingSymptoms: record.presenting_symptoms_th,
    vitalSigns: record.vital_signs_th,
    neuroFindings: record.neuro_findings_th,
    ctSummary: record.ct_summary_th,
    riskFactors: record.risk_factors_th,
    likelyTerritory: record.likely_territory,
    syndrome: record.syndrome_th,
    questions: record.questions,
    feedbackSummary: record.feedback_summary_th,
    alternativeConsiderations: record.alternative_considerations_th,
    nursingPriorities: record.nursing_concerns_th,
    reviewRequired: needsExpertReview(record)
  };
}

export function mapReperfusionMode(mode: string): ReperfusionMode {
  if (mode === "early" || mode === "delayed") return mode;
  return "none";
}

export function mapIschemiaRecord(record: DirectusIschemiaSimulation): IschemiaSimulation {
  return {
    id: record.id,
    titleThai: record.title_th,
    titleEnglish: record.title_en,
    summary: record.summary_th || record.summary_en,
    mode: mapReperfusionMode(record.mode),
    teachingNotes: record.teaching_notes_th,
    cautionNotes: record.caution_notes_th,
    reviewRequired: needsExpertReview(record)
  };
}

export function mapMedicalReferenceRecord(record: DirectusMedicalReference): MedicalReference {
  return {
    id: record.id,
    titleThai: record.title_th,
    titleEnglish: record.title_en,
    sourceName: record.source_name,
    url: record.url,
    summary: record.summary_th || record.summary_en,
    module: record.module,
    reviewRequired: needsExpertReview(record)
  };
}

export function mapReviewLogRecord(record: DirectusReviewLog): ReviewLog {
  return {
    id: record.id,
    module: record.module,
    contentId: record.content_id,
    reviewStatus: record.decision,
    reviewerNote: record.reviewer_note,
    reviewedBy: record.reviewed_by ?? record.reviewer_role,
    lastReviewedAt: record.last_reviewed_at
  };
}

export function mapReviewDashboardRecord(record: DirectusMedicalContentRecord): NormalizedMedicalContentItem {
  return {
    id: record.id,
    module: dashboardModuleByCollection[record.collection],
    sourceFile: "data/directusSeed.ts",
    sourceCollection: record.collection,
    titleTh: record.title_th,
    titleEn: record.title_en,
    summaryTh: record.summary_th,
    summaryEn: record.summary_en,
    reviewStatus: mapReviewStatus(record),
    referencesNeeded: record.references_needed,
    reviewerNote: record.reviewer_note,
    lastReviewedAt: record.last_reviewed_at,
    reviewedBy: record.reviewed_by,
    isPublished: record.is_published,
    sortOrder: record.sort_order,
    keyFindingsTh: record.key_findings_th,
    nursingConcernsTh: record.nursing_concerns_th,
    localizationPearlsTh: record.localization_pearls_th,
    cautionNotesTh: record.caution_notes_th,
    raw: record
  };
}
