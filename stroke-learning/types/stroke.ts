// UI-facing stroke types (camelCase)

export type TerritoryId = string;
export type ReperfusionMode = 'none' | 'early' | 'delayed';
export type NursingCategory = string;

export interface TerritoryFinding {
  category: string;
  labelThai: string;
  labelEnglish: string;
  description: string;
}

export interface CaseQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  feedback: string;
}

export interface StrokeTerritory {
  id: TerritoryId; titleThai: string; titleEnglish: string; shortLabel: string;
  territory: string; summary: string; commonFindings: TerritoryFinding[];
  nursingConcerns: string[]; localizationPearls: string[]; cautionNotes: string[];
  reviewRequired: boolean; color: string; accentColor: string;
}

export interface NIHSSItem {
  id: string; order: number; titleThai: string; titleEnglish: string; purpose: string;
  commonMistakes: string[]; localizationRelevance: string; cautionNotes: string[];
  reviewRequired: boolean;
}

export interface NursingTopic {
  id: string; category: NursingCategory; titleThai: string; titleEnglish: string;
  keyPoint: string; whyItMatters: string; bedsideConcern: string;
  warningSigns: string[]; localProtocolNote: string; reviewRequired: boolean;
}

export interface StrokeCase {
  id: string; title: string; ageRange: string; chiefComplaint: string;
  lastKnownWell: string; presentingSymptoms: string[]; vitalSigns: string[];
  neuroFindings: string[]; ctSummary: string; riskFactors: string[];
  likelyTerritory: string; syndrome: string; questions: CaseQuestion[];
  feedbackSummary: string; alternativeConsiderations: string[];
  nursingPriorities: string[]; reviewRequired: boolean;
}

export interface IschemiaSimulation {
  id: string; titleThai: string; titleEnglish: string; summary: string; mode: ReperfusionMode;
  teachingNotes: string[]; cautionNotes: string[]; reviewRequired: boolean;
}

export interface MedicalReference {
  id: string; titleThai: string; titleEnglish: string; sourceName: string; url: string;
  summary: string; module: string; reviewRequired: boolean;
}

export interface ReviewLog {
  id: string; module: string; contentId: string; reviewStatus: string;
  reviewerNote: string; reviewedBy: string; lastReviewedAt: string;
}
