import { CasesClient } from "@/app/cases/CasesClient";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function CasesPage() {
  const strokeCases = await contentAdapter.getCaseScenarios();

  return <CasesClient strokeCases={strokeCases} />;
}
