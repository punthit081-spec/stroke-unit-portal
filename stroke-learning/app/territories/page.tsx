import { TerritoriesClient } from "@/app/territories/TerritoriesClient";
import { contentAdapter } from "@/lib/content/contentAdapter";

export default async function TerritoriesPage() {
  const strokeTerritories = await contentAdapter.getStrokeTerritories();

  return <TerritoriesClient strokeTerritories={strokeTerritories} />;
}
