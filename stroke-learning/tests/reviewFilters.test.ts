import { describe, expect, it } from "vitest";
import { isReviewedAndPublished } from "@/lib/content/reviewFilters";
import type { DirectusReviewableFields } from "@/types/content";

describe("public content publication gate", () => {
  const statuses: DirectusReviewableFields["review_status"][] = ["draft", "needs_review", "reviewed", "expert_reviewed", "archived"];
  it.each(statuses)("hides unpublished %s records", (review_status) => {
    expect(isReviewedAndPublished({ review_status, is_published: false })).toBe(false);
  });
  it.each(statuses)("checks review status even if %s is marked published", (review_status) => {
    expect(isReviewedAndPublished({ review_status, is_published: true })).toBe(["reviewed", "expert_reviewed"].includes(review_status));
  });
});
