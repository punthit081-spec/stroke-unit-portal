import { SimulatorClient } from "@/app/simulator/SimulatorClient";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function SimulatorPage() {
  const strokeTerritories = await contentAdapter.getStrokeTerritories();

  return <SimulatorClient strokeTerritories={strokeTerritories} />;
}
