import { ContentReviewDashboard } from "@/components/content-review/ContentReviewDashboard";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function ContentReviewPage() {
  const items = await contentAdapter.getReviewItems();

  return <ContentReviewDashboard items={items} />;
}
