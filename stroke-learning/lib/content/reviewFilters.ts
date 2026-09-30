import type { DirectusReviewableFields } from '@/types/content';
export function isReviewedAndPublished(record: Pick<DirectusReviewableFields, 'review_status' | 'is_published'>) {
  return record.is_published && (record.review_status === 'reviewed' || record.review_status === 'expert_reviewed');
}
export function bySortOrder(a: Pick<DirectusReviewableFields, 'sort_order'>, b: Pick<DirectusReviewableFields, 'sort_order'>) {
  return a.sort_order - b.sort_order;
}
