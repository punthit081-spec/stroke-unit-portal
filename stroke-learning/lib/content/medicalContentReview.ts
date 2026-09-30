import type { NormalizedMedicalContentItem, ReviewDashboardModule, ReviewDashboardStatus } from '@/types/medicalContent';

export const reviewModules: ReviewDashboardModule[] = ['territories', 'nihss', 'nursing', 'cases', 'simulator', 'references', 'review_logs'];
export const reviewStatuses: ReviewDashboardStatus[] = ['pending', 'reviewed', 'needs_revision', 'uncertain'];

export function itemMatchesQuery(item: NormalizedMedicalContentItem, query: string) {
  if (!query.trim()) return true;
  const lower = query.toLowerCase().trim();
  const searchText = [item.titleTh, item.titleEn, item.summaryTh, item.summaryEn, item.sourceFile, item.sourceCollection, ...item.keyFindingsTh, ...item.nursingConcernsTh, ...item.localizationPearlsTh, ...item.cautionNotesTh].join(' ').toLowerCase();
  return searchText.includes(lower);
}
