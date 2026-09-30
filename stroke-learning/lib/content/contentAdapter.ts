import {
  directusCaseScenarios,
  directusIschemiaSimulations,
  directusMedicalReferences,
  directusNIHSSItems,
  directusNursingTopics,
  directusReviewLogs,
  directusStrokeTerritories
} from "@/data/directusSeed";
import { bySortOrder, isReviewedAndPublished } from "@/lib/content/reviewFilters";
import {
  mapCaseRecord,
  mapIschemiaRecord,
  mapMedicalReferenceRecord,
  mapNIHSSRecord,
  mapNursingRecord,
  mapReviewDashboardRecord,
  mapReviewLogRecord,
  mapTerritoryRecord
} from "@/lib/content/mappers";
import type { DirectusMedicalContentRecord } from "@/types/content";
import type { NormalizedMedicalContentItem } from "@/types/medicalContent";
import type {
  IschemiaSimulation,
  MedicalReference,
  NIHSSItem,
  NursingTopic,
  ReviewLog,
  StrokeCase,
  StrokeTerritory
} from "@/types/stroke";

export interface ContentAdapter {
  source: "local" | "directus";
  getStrokeTerritories: () => Promise<StrokeTerritory[]>;
  getNIHSSItems: () => Promise<NIHSSItem[]>;
  getNursingTopics: () => Promise<NursingTopic[]>;
  getCaseScenarios: () => Promise<StrokeCase[]>;
  getIschemiaSimulations: () => Promise<IschemiaSimulation[]>;
  getMedicalReferences: () => Promise<MedicalReference[]>;
  getReviewLogs: () => Promise<ReviewLog[]>;
  getReviewItems: () => Promise<NormalizedMedicalContentItem[]>;
}

const directusReviewRecords: DirectusMedicalContentRecord[] = [
  ...directusStrokeTerritories,
  ...directusNIHSSItems,
  ...directusNursingTopics,
  ...directusCaseScenarios,
  ...directusIschemiaSimulations,
  ...directusMedicalReferences,
  ...directusReviewLogs
];

export const localContentAdapter: ContentAdapter = {
  source: "local",
  getStrokeTerritories: async () =>
    directusStrokeTerritories.filter(isReviewedAndPublished).sort(bySortOrder).map(mapTerritoryRecord),
  getNIHSSItems: async () => directusNIHSSItems.filter(isReviewedAndPublished).sort(bySortOrder).map(mapNIHSSRecord),
  getNursingTopics: async () =>
    directusNursingTopics.filter(isReviewedAndPublished).sort(bySortOrder).map(mapNursingRecord),
  getCaseScenarios: async () =>
    directusCaseScenarios.filter(isReviewedAndPublished).sort(bySortOrder).map(mapCaseRecord),
  getIschemiaSimulations: async () =>
    directusIschemiaSimulations.filter(isReviewedAndPublished).sort(bySortOrder).map(mapIschemiaRecord),
  getMedicalReferences: async () =>
    directusMedicalReferences.filter(isReviewedAndPublished).sort(bySortOrder).map(mapMedicalReferenceRecord),
  getReviewLogs: async () => directusReviewLogs.filter(isReviewedAndPublished).sort(bySortOrder).map(mapReviewLogRecord),
  getReviewItems: async () =>
    directusReviewRecords
      .map(mapReviewDashboardRecord)
      .sort((a, b) => a.module.localeCompare(b.module) || a.sortOrder - b.sortOrder || a.titleEn.localeCompare(b.titleEn))
};

export const contentAdapter = localContentAdapter;
