export type ReviewDashboardModule = 'territories' | 'nihss' | 'nursing' | 'cases' | 'simulator' | 'references' | 'review_logs';
export type ReviewDashboardStatus = 'pending' | 'reviewed' | 'needs_revision' | 'uncertain';

export interface NormalizedMedicalContentItem {
  id: string; module: ReviewDashboardModule; sourceFile: string; sourceCollection: string;
  titleTh: string; titleEn: string; summaryTh: string; summaryEn: string;
  reviewStatus: ReviewDashboardStatus; referencesNeeded: boolean; reviewerNote: string;
  lastReviewedAt: string; reviewedBy: string; isPublished: boolean; sortOrder: number;
  keyFindingsTh: string[]; nursingConcernsTh: string[]; localizationPearlsTh: string[];
  cautionNotesTh: string[]; raw: unknown;
}
