import { NIHSSClient } from "@/app/nihss/NIHSSClient";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function NIHSSPage() {
  const nihssItems = await contentAdapter.getNIHSSItems();

  return <NIHSSClient nihssItems={nihssItems} />;
}
