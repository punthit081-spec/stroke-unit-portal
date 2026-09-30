import { NursingClient } from "@/app/nursing/NursingClient";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function NursingPage() {
  const nursingTopics = await contentAdapter.getNursingTopics();

  return <NursingClient nursingTopics={nursingTopics} />;
}
