// Directus-shaped storage types (snake_case)
import type { TerritoryFinding, CaseQuestion } from '@/types/stroke';

export type ReviewStatus = 'draft' | 'needs_review' | 'reviewed' | 'expert_reviewed' | 'archived';

export type MedicalModule =
  | 'territories' | 'nihss' | 'nursing' | 'cases' | 'simulator' | 'references' | 'review_logs' | 'review'
  | 'stroke_territories' | 'nihss_items' | 'nursing_topics' | 'case_scenarios'
  | 'ischemia_simulations' | 'medical_references' | 'review_logs';

export interface DirectusReviewableFields {
  id: string; module: MedicalModule; title_th: string; title_en: string;
  summary_th: string; summary_en: string; key_findings_th: string[];
  nursing_concerns_th: string[]; localization_pearls_th: string[]; caution_notes_th: string[];
  review_status: ReviewStatus; references_needed: boolean; reviewer_note: string;
  last_reviewed_at: string; reviewed_by: string; is_published: boolean; sort_order: number;
}

interface DirectusCollectionRecord extends DirectusReviewableFields { collection: MedicalModule; }

export interface DirectusStrokeTerritory extends DirectusCollectionRecord {
  collection: 'stroke_territories'; territory_key: string; short_label: string;
  territory_group: string; findings: TerritoryFinding[]; color: string; accent_color: string;
}

export interface DirectusNIHSSItem extends DirectusCollectionRecord {
  collection: 'nihss_items'; item_order: number;
  common_mistakes_th: string[]; localization_relevance_th: string;
}

export interface DirectusNursingTopic extends DirectusCollectionRecord {
  collection: 'nursing_topics'; category: string; key_point_th: string;
  why_it_matters_th: string; bedside_concern_th: string;
  warning_signs_th: string[]; local_protocol_note_th: string;
}

export interface DirectusCaseScenario extends DirectusCollectionRecord {
  collection: 'case_scenarios'; age_range_th: string; chief_complaint_th: string;
  last_known_well_th: string; presenting_symptoms_th: string[]; vital_signs_th: string[];
  neuro_findings_th: string[]; ct_summary_th: string; risk_factors_th: string[];
  likely_territory: string; syndrome_th: string;
  questions: CaseQuestion[];
  feedback_summary_th: string; alternative_considerations_th: string[];
}

export interface DirectusIschemiaSimulation extends DirectusCollectionRecord {
  collection: 'ischemia_simulations'; mode: string;
  model_limitations_th: string[]; teaching_notes_th: string[];
}

export interface DirectusMedicalReference extends DirectusCollectionRecord {
  collection: 'medical_references'; source_name: string; url: string;
  citation_note: string; related_collections: MedicalModule[];
}

export interface DirectusReviewLog extends DirectusCollectionRecord {
  collection: 'review_logs'; content_collection: string; content_id: string;
  decision: string; reviewer_role: string;
}

export type DirectusMedicalContentRecord = DirectusStrokeTerritory | DirectusNIHSSItem | DirectusNursingTopic | DirectusCaseScenario | DirectusIschemiaSimulation | DirectusMedicalReference | DirectusReviewLog;
