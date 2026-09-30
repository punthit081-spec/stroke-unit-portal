"use client";

import { assetPath } from "@/lib/assetPath";

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type { ReactNode } from "react";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";
import {
  Brain,
  Eye,
  EyeOff,
  Focus,
  Maximize2,
  RotateCcw,
  Search,
  X
} from "lucide-react";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";
import { cn } from "@/lib/utils";
import { AnatomyWorkspace } from "@/components/brain/AnatomyWorkspace";
import { ArterialWorkspace } from "@/components/brain/ArterialWorkspace";
import { arteryTerritoryLessons, cerebralArteries, type ArteryLayers } from "@/data/cerebralArteries";
import { CerebralArteries, type ArterialLayerProps } from "@/components/brain/CerebralArteries";
import { brainViews, fitBrainDistance, hemisphereNames, visibleStructures, type BrainView, type BrainExposure } from "@/lib/brainPresentation";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

type ViewerMode = "natural" | "lobes" | "anatomy" | "vascular";

interface BrainFactsViewerProps {
  territories: StrokeTerritory[];
  selectedId: TerritoryId;
  onSelect: (id: TerritoryId) => void;
  compact?: boolean;
}

interface MaterialSnapshot {
  color: THREE.Color;
  emissive: THREE.Color;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
}

interface RegionInfo {
  labelThai: string;
  labelEnglish: string;
  color: string;
  territoryId?: TerritoryId;
  group?: string;
  descriptionThai?: string;
  functionThai?: string;
  clinicalThai?: string;
}

const DEFAULT_TISSUE_COLOR = "#c9969b";
const BRAIN_TISSUE_HIGHLIGHT = "#f4d7d4";
const BRAIN_TISSUE_EMISSIVE = "#3a1f25";

const anatomicalTissueColors: Record<string, string> = {
  "Brain-cerebral_hemisphere-left": "#cfa0a4",
  "Brain-cerebral_hemisphere-right": "#cfa0a4",
  "Brain-cerebellum": "#b97f86",
  "Brain-brain_stem-midbrain": "#c49397",
  "Brain-brain_stem-pons": "#ca9b9a",
  "Brain-brain_stem-medulla_oblongata": "#bd898e",
  "Brain-thalamus": "#ae7c82",
  "Brain-corpus_callosum": "#e3d4c4",
  "Brain-ventricles": "#79aeb4",
  "Brain-basal_ganglia-caudate_nucleus": "#a96f76",
  "Brain-basal_ganglia-putamen": "#b87978",
  "Brain-basal_ganglia-globus_pallidus": "#9d7670",
  "Brain-basal_ganglia-substantia_nigra": "#62565b"
};

const lobeTissueColors: Record<string, string> = {
  "Lobe-left-frontal": "#d9a8ad",
  "Lobe-right-frontal": "#d9a8ad",
  "Lobe-left-parietal": "#c28d97",
  "Lobe-right-parietal": "#c28d97",
  "Lobe-left-temporal": "#a9707d",
  "Lobe-right-temporal": "#a9707d",
  "Lobe-left-occipital": "#855766",
  "Lobe-right-occipital": "#855766"
};

const MODEL_PATHS: Record<ViewerMode, string> = {
  natural: assetPath("/models/brain_anatomy.glb"),
  lobes: assetPath("/models/brain_lobes.glb"),
  anatomy: assetPath("/models/brain_anatomy.glb"),
  vascular: assetPath("/models/brain_vascular.glb")
};

const BRAINFOCUS_TEXTURE_PATHS = [
  assetPath("/models/brainfacts-original/textures/cerebral_left_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/cerebral_left_occlusion_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/cerebral_right_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/cerebral_right_occlusion_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/brainstem_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/brainstem_occlusion_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/external_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/external_occlusion_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/basalganglia_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/basalganglia_occlusion_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/limbic_tex.jpg"),
  assetPath("/models/brainfacts-original/textures/limbic_occlusion_tex.jpg")
];

type BrainFactsTextureGroup =
  | "cerebralLeft"
  | "cerebralRight"
  | "brainstem"
  | "external"
  | "basalganglia"
  | "limbic";

const anatomyTextureGroupByMesh: Record<string, BrainFactsTextureGroup> = {
  "Brain-cerebral_hemisphere-left": "cerebralLeft",
  "Brain-cerebral_hemisphere-right": "cerebralRight",
  "Brain-cerebellum": "external",
  "Brain-brain_stem-midbrain": "brainstem",
  "Brain-brain_stem-pons": "brainstem",
  "Brain-brain_stem-medulla_oblongata": "brainstem",
  "Brain-thalamus": "external",
  "Brain-corpus_callosum": "external",
  "Brain-ventricles": "external",
  "Brain-basal_ganglia-caudate_nucleus": "basalganglia",
  "Brain-basal_ganglia-putamen": "basalganglia",
  "Brain-basal_ganglia-globus_pallidus": "basalganglia",
  "Brain-basal_ganglia-substantia_nigra": "basalganglia"
};

const VIEWER_MODES: Array<{
  id: ViewerMode;
  labelThai: string;
  labelEnglish: string;
}> = [
  { id: "natural", labelThai: "สีธรรมชาติ", labelEnglish: "Natural" },
  { id: "lobes", labelThai: "กลีบสมอง", labelEnglish: "Lobes" },
  { id: "anatomy", labelThai: "กายวิภาค", labelEnglish: "Anatomy" },
  { id: "vascular", labelThai: "หลอดเลือด", labelEnglish: "Vascular" }
];

const territoryToMeshes: Record<TerritoryId, string[]> = {
  "left-mca": ["Brain-cerebral_hemisphere-left"],
  "right-mca": ["Brain-cerebral_hemisphere-right"],
  aca: [
    "Brain-cerebral_hemisphere-left",
    "Brain-cerebral_hemisphere-right",
    "Brain-corpus_callosum"
  ],
  pca: [
    "Brain-thalamus",
    "Brain-cerebral_hemisphere-left",
    "Brain-cerebral_hemisphere-right"
  ],
  vertebrobasilar: [
    "Brain-brain_stem-midbrain",
    "Brain-brain_stem-pons",
    "Brain-brain_stem-medulla_oblongata",
    "Brain-cerebellum"
  ],
  brainstem: [
    "Brain-brain_stem-midbrain",
    "Brain-brain_stem-pons",
    "Brain-brain_stem-medulla_oblongata"
  ],
  cerebellum: ["Brain-cerebellum"],
  "internal-capsule": [
    "Brain-thalamus",
    "Brain-basal_ganglia-globus_pallidus"
  ],
  "basal-ganglia": [
    "Brain-basal_ganglia-caudate_nucleus",
    "Brain-basal_ganglia-putamen",
    "Brain-basal_ganglia-globus_pallidus",
    "Brain-basal_ganglia-substantia_nigra"
  ]
};

const territoryToVascularMeshes: Record<TerritoryId, string[]> = {
  "left-mca": ["Vascular-left-MCA"],
  "right-mca": ["Vascular-right-MCA"],
  aca: [
    "Vascular-left-ACA",
    "Vascular-right-ACA",
    "Vascular-ACA-Corpus-callosum"
  ],
  pca: [
    "Vascular-left-PCA",
    "Vascular-right-PCA",
    "Vascular-PCA-Thalamus"
  ],
  vertebrobasilar: [
    "Vascular-VB-Substantia-nigra",
    "Vascular-VB-Midbrain",
    "Vascular-VB-Pons",
    "Vascular-VB-Medulla",
    "Vascular-VB-Cerebellum"
  ],
  brainstem: [
    "Vascular-VB-Substantia-nigra",
    "Vascular-VB-Midbrain",
    "Vascular-VB-Pons",
    "Vascular-VB-Medulla"
  ],
  cerebellum: ["Vascular-VB-Cerebellum"],
  "internal-capsule": [
    "Vascular-MCA-Caudate-nucleus",
    "Vascular-MCA-Globus-pallidus"
  ],
  "basal-ganglia": [
    "Vascular-MCA-Caudate-nucleus",
    "Vascular-MCA-Putamen",
    "Vascular-MCA-Globus-pallidus"
  ]
};

const anatomyRegions: Record<string, RegionInfo> = {
  "Brain-cerebral_hemisphere-left": {
    labelThai: "สมองใหญ่ซีกซ้าย",
    labelEnglish: "Left cerebral hemisphere",
    color: "#c8949e",
    territoryId: "left-mca"
  },
  "Brain-cerebral_hemisphere-right": {
    labelThai: "สมองใหญ่ซีกขวา",
    labelEnglish: "Right cerebral hemisphere",
    color: "#86a6cf",
    territoryId: "right-mca"
  },
  "Brain-cerebellum": {
    labelThai: "สมองน้อย",
    labelEnglish: "Cerebellum",
    color: "#e1ae62",
    territoryId: "cerebellum"
  },
  "Brain-brain_stem-midbrain": {
    labelThai: "สมองส่วนกลาง",
    labelEnglish: "Midbrain",
    color: "#ae7cc2",
    territoryId: "brainstem"
  },
  "Brain-brain_stem-pons": {
    labelThai: "พอนส์",
    labelEnglish: "Pons",
    color: "#9b73b1",
    territoryId: "brainstem"
  },
  "Brain-brain_stem-medulla_oblongata": {
    labelThai: "เมดัลลา",
    labelEnglish: "Medulla oblongata",
    color: "#8868a0",
    territoryId: "brainstem"
  },
  "Brain-thalamus": {
    labelThai: "ทาลามัส",
    labelEnglish: "Thalamus",
    color: "#4baed1",
    territoryId: "pca"
  },
  "Brain-corpus_callosum": {
    labelThai: "คอร์ปัสคาโลซัม",
    labelEnglish: "Corpus callosum",
    color: "#df7a93",
    territoryId: "aca"
  },
  "Brain-ventricles": {
    labelThai: "โพรงสมอง",
    labelEnglish: "Ventricles",
    color: "#55b5ab"
  },
  "Brain-basal_ganglia-caudate_nucleus": {
    labelThai: "คอเดตนิวเคลียส",
    labelEnglish: "Caudate nucleus",
    color: "#df6169",
    territoryId: "basal-ganglia"
  },
  "Brain-basal_ganglia-putamen": {
    labelThai: "พูทาเมน",
    labelEnglish: "Putamen",
    color: "#eb9239",
    territoryId: "basal-ganglia"
  },
  "Brain-basal_ganglia-globus_pallidus": {
    labelThai: "โกลบัสแพลลิดัส",
    labelEnglish: "Globus pallidus",
    color: "#70ad6f",
    territoryId: "basal-ganglia"
  },
  "Brain-basal_ganglia-substantia_nigra": {
    labelThai: "ซับสแตนเชียไนกรา",
    labelEnglish: "Substantia nigra",
    color: "#545862",
    territoryId: "basal-ganglia"
  }
};

const anatomyLearningContent: Record<
  string,
  Pick<RegionInfo, "group" | "descriptionThai" | "functionThai" | "clinicalThai">
> = {
  "Brain-cerebral_hemisphere-left": {
    group: "Cerebrum",
    descriptionThai: "สมองใหญ่ซีกซ้าย ประกอบด้วย cerebral cortex และ white matter เชื่อมโยงกับโครงสร้างส่วนลึก",
    functionThai: "เกี่ยวข้องกับการเคลื่อนไหวและความรู้สึกด้านขวา รวมถึงภาษาในคนส่วนใหญ่",
    clinicalThai: "รอยโรคอาจสัมพันธ์กับ aphasia และอ่อนแรงหรือชาด้านขวา โดยขึ้นกับตำแหน่งและขนาดรอยโรค"
  },
  "Brain-cerebral_hemisphere-right": {
    group: "Cerebrum",
    descriptionThai: "สมองใหญ่ซีกขวา ประกอบด้วย cerebral cortex และ white matter เชื่อมโยงกับโครงสร้างส่วนลึก",
    functionThai: "เกี่ยวข้องกับการเคลื่อนไหวและความรู้สึกด้านซ้าย การรับรู้เชิงพื้นที่ และ attention",
    clinicalThai: "รอยโรคขนาดใหญ่อาจสัมพันธ์กับ left neglect และอ่อนแรงหรือชาด้านซ้าย"
  },
  "Brain-cerebellum": {
    group: "Posterior fossa",
    descriptionThai: "สมองน้อยอยู่ด้านหลังของก้านสมอง ภายใน posterior fossa และเชื่อมต่อผ่าน cerebellar peduncles",
    functionThai: "ช่วยประสานการเคลื่อนไหว การทรงตัว ความแม่นยำ และ motor learning",
    clinicalThai: "ความผิดปกติอาจทำให้ ataxia, dysmetria, nystagmus หรือการทรงตัวเสีย"
  },
  "Brain-brain_stem-midbrain": {
    group: "Brainstem",
    descriptionThai: "Midbrain เป็นส่วนบนของก้านสมอง อยู่ระหว่าง diencephalon กับ pons",
    functionThai: "เกี่ยวข้องกับการเคลื่อนไหวตา reflex ทางการมองเห็นและการได้ยิน รวมถึง motor pathways",
    clinicalThai: "รอยโรคอาจมีความผิดปกติของการกลอกตา รูม่านตา ระดับความรู้สึกตัว หรือ motor deficit"
  },
  "Brain-brain_stem-pons": {
    group: "Brainstem",
    descriptionThai: "Pons เป็นส่วนกลางของก้านสมอง อยู่หน้าสมองน้อยและเหนือ medulla",
    functionThai: "เป็นทางผ่านของ motor–sensory tracts และเกี่ยวข้องกับการควบคุมใบหน้า การกลอกตา และการหายใจ",
    clinicalThai: "รอยโรคอาจทำให้ facial weakness, gaze abnormality, dysarthria หรือ crossed neurological signs"
  },
  "Brain-brain_stem-medulla_oblongata": {
    group: "Brainstem",
    descriptionThai: "Medulla เป็นส่วนล่างของก้านสมอง ต่อเนื่องกับไขสันหลัง",
    functionThai: "ควบคุมหน้าที่อัตโนมัติสำคัญและเป็นทางผ่านของ motor–sensory pathways",
    clinicalThai: "รอยโรคอาจกระทบการกลืน เสียง การทรงตัว การหายใจ และเกิด crossed neurological signs"
  },
  "Brain-thalamus": {
    group: "Deep structures",
    descriptionThai: "Thalamus เป็นโครงสร้างคู่ส่วนลึก อยู่ข้าง third ventricle",
    functionThai: "ถ่ายทอดและประมวลข้อมูล sensory–motor หลายระบบไปยัง cerebral cortex",
    clinicalThai: "รอยโรคอาจทำให้ hemisensory loss, altered alertness หรือความผิดปกติด้านภาษาและการรับรู้"
  },
  "Brain-corpus_callosum": {
    group: "White matter",
    descriptionThai: "Corpus callosum เป็นมัดใยประสาทขนาดใหญ่ที่เชื่อมสมองใหญ่ซีกซ้ายและขวา",
    functionThai: "ช่วยให้ข้อมูล sensory, motor และ cognitive แลกเปลี่ยนระหว่างสองซีกสมอง",
    clinicalThai: "รอยโรคอาจเกิด disconnection syndrome ซึ่งอาการขึ้นกับตำแหน่งของเส้นใยที่ได้รับผล"
  },
  "Brain-ventricles": {
    group: "CSF spaces",
    descriptionThai: "ระบบโพรงสมองประกอบด้วย lateral, third และ fourth ventricles ซึ่งเชื่อมต่อกัน",
    functionThai: "บรรจุและช่วยหมุนเวียน cerebrospinal fluid เพื่อพยุงและรักษาสภาพแวดล้อมของสมอง",
    clinicalThai: "ขนาดหรือรูปร่างที่เปลี่ยนไปอาจสะท้อน hydrocephalus, mass effect หรือ brain volume loss"
  },
  "Brain-basal_ganglia-caudate_nucleus": {
    group: "Basal ganglia",
    descriptionThai: "Caudate nucleus เป็นส่วนหนึ่งของ striatum และวางตัวตามแนว lateral ventricle",
    functionThai: "มีบทบาทในวงจรการเลือกการเคลื่อนไหว การเรียนรู้จากรางวัล และพฤติกรรม",
    clinicalThai: "รอยโรคอาจสัมพันธ์กับ movement, cognition หรือ behavioral change"
  },
  "Brain-basal_ganglia-putamen": {
    group: "Basal ganglia",
    descriptionThai: "Putamen เป็นส่วนด้านข้างของ basal ganglia และเป็นส่วนหนึ่งของ striatum",
    functionThai: "รับข้อมูลจาก cortex และมีบทบาทสำคัญในการวางแผนและปรับการเคลื่อนไหว",
    clinicalThai: "บริเวณนี้พบได้ใน lacunar และ deep perforator stroke ซึ่งอาจเกิด pure motor หรือ sensorimotor deficit"
  },
  "Brain-basal_ganglia-globus_pallidus": {
    group: "Basal ganglia",
    descriptionThai: "Globus pallidus อยู่ด้านในของ putamen และแบ่งเป็น external กับ internal segments",
    functionThai: "เป็นส่วนสำคัญของ output pathway ที่ปรับการเริ่มและหยุดการเคลื่อนไหว",
    clinicalThai: "ความผิดปกติอาจสัมพันธ์กับการเคลื่อนไหวช้าหรือผิดปกติ และพบ signal change ได้จากหลายสาเหตุ"
  },
  "Brain-basal_ganglia-substantia_nigra": {
    group: "Midbrain nuclei",
    descriptionThai: "Substantia nigra เป็นนิวเคลียสสีเข้มใน midbrain และเชื่อมกับ striatum",
    functionThai: "dopaminergic neurons ช่วยปรับวงจร basal ganglia และการควบคุมการเคลื่อนไหว",
    clinicalThai: "การสูญเสียเซลล์ dopaminergic มีความสัมพันธ์สำคัญกับ Parkinson disease"
  }
};

const lobeRegions: Record<string, RegionInfo> = {
  "Lobe-left-frontal": {
    labelThai: "กลีบหน้าซีกซ้าย",
    labelEnglish: "Left frontal lobe",
    color: "#e76f83"
  },
  "Lobe-right-frontal": {
    labelThai: "กลีบหน้าซีกขวา",
    labelEnglish: "Right frontal lobe",
    color: "#e76f83"
  },
  "Lobe-left-parietal": {
    labelThai: "กลีบข้างซีกซ้าย",
    labelEnglish: "Left parietal lobe",
    color: "#39b9d4"
  },
  "Lobe-right-parietal": {
    labelThai: "กลีบข้างซีกขวา",
    labelEnglish: "Right parietal lobe",
    color: "#39b9d4"
  },
  "Lobe-left-temporal": {
    labelThai: "กลีบขมับซีกซ้าย",
    labelEnglish: "Left temporal lobe",
    color: "#e7a83e"
  },
  "Lobe-right-temporal": {
    labelThai: "กลีบขมับซีกขวา",
    labelEnglish: "Right temporal lobe",
    color: "#e7a83e"
  },
  "Lobe-left-occipital": {
    labelThai: "กลีบท้ายทอยซีกซ้าย",
    labelEnglish: "Left occipital lobe",
    color: "#8f7ae5"
  },
  "Lobe-right-occipital": {
    labelThai: "กลีบท้ายทอยซีกขวา",
    labelEnglish: "Right occipital lobe",
    color: "#8f7ae5"
  }
};

const vascularColors = {
  ACA: "#55d6a9",
  MCA: "#f06f7d",
  PCA: "#8f7ae5",
  VB: "#e7a83e"
};

const modeLegends: Record<
  ViewerMode,
  Array<{ label: string; color: string }>
> = {
  natural: [
    { label: "Cortex", color: "#cfa0a4" },
    { label: "White matter", color: "#e3d4c4" },
    { label: "Cerebellum", color: "#b97f86" },
    { label: "Brainstem", color: "#c49397" }
  ],
  lobes: [
    { label: "Frontal", color: "#d9a8ad" },
    { label: "Parietal", color: "#c28d97" },
    { label: "Temporal", color: "#a9707d" },
    { label: "Occipital", color: "#855766" }
  ],
  anatomy: [
    { label: "Cortex", color: "#cfa0a4" },
    { label: "White matter / CSF", color: "#e3d4c4" },
    { label: "Deep nuclei", color: "#a96f76" },
    { label: "Cerebellum", color: "#b97f86" }
  ],
  vascular: [
    { label: "ACA", color: vascularColors.ACA },
    { label: "MCA", color: vascularColors.MCA },
    { label: "PCA", color: vascularColors.PCA },
    { label: "VB", color: vascularColors.VB }
  ]
};

const anatomyControlGroups = [
  {
    label: "สมองใหญ่",
    names: [
      "Brain-cerebral_hemisphere-left",
      "Brain-cerebral_hemisphere-right"
    ]
  },
  {
    label: "โครงสร้างแนวกึ่งกลาง",
    names: [
      "Brain-thalamus",
      "Brain-corpus_callosum",
      "Brain-ventricles"
    ]
  },
  {
    label: "Basal ganglia",
    names: [
      "Brain-basal_ganglia-caudate_nucleus",
      "Brain-basal_ganglia-putamen",
      "Brain-basal_ganglia-globus_pallidus",
      "Brain-basal_ganglia-substantia_nigra"
    ]
  },
  {
    label: "ก้านสมอง",
    names: [
      "Brain-brain_stem-midbrain",
      "Brain-brain_stem-pons",
      "Brain-brain_stem-medulla_oblongata"
    ]
  },
  {
    label: "สมองน้อย",
    names: ["Brain-cerebellum"]
  }
];

function getVascularRegionInfo(name: string): RegionInfo | undefined {
  if (!name.startsWith("Vascular-")) return undefined;

  const parts = name.split("-");
  const side = parts[1] === "left" || parts[1] === "right" ? parts[1] : null;
  const territory = side ? parts[2] : parts[1];
  const detail = parts.slice(side ? 3 : 2).join(" ").replaceAll("-", " ");
  const territoryId =
    territory === "ACA"
      ? "aca"
      : territory === "PCA"
        ? "pca"
        : territory === "VB"
          ? detail.includes("Cerebellum")
            ? "cerebellum"
            : detail
                ? "brainstem"
                : "vertebrobasilar"
          : side === "left"
            ? "left-mca"
            : side === "right"
              ? "right-mca"
              : "basal-ganglia";

  return {
    labelThai: `${side === "left" ? "ซ้าย · " : side === "right" ? "ขวา · " : ""}${territory}${detail ? ` · ${detail}` : ""}`,
    labelEnglish: `${side ? `${side[0].toUpperCase()}${side.slice(1)} ` : ""}${territory} territory${detail ? ` · ${detail}` : ""}`,
    color:
      vascularColors[territory as keyof typeof vascularColors] ?? "#7dd3fc",
    territoryId
  };
}

function getRegionInfo(
  name: string | null | undefined
): RegionInfo | undefined {
  if (!name) return undefined;
  const anatomy = anatomyRegions[name];
  if (anatomy) return { ...anatomy, ...anatomyLearningContent[name] };
  return lobeRegions[name] ?? getVascularRegionInfo(name);
}

function getInteractiveRegionName(object?: THREE.Object3D | null) {
  let current = object;

  while (current) {
    if (getRegionInfo(current.name)) return current.name;
    current = current.parent;
  }

  return null;
}

function getClosestInteractiveRegion(
  intersections?: Array<{ object: THREE.Object3D }>,
  fallbackObject?: THREE.Object3D
) {
  for (const intersection of intersections ?? []) {
    if (!intersection.object.visible) continue;
    const name = getInteractiveRegionName(intersection.object);
    if (name) return name;
  }

  return fallbackObject?.visible ? getInteractiveRegionName(fallbackObject) : null;
}

function getModelColor(name: string, mode: ViewerMode) {
  if (mode === "lobes") {
    return lobeTissueColors[name] ?? DEFAULT_TISSUE_COLOR;
  }
  if (mode === "vascular") {
    return getVascularRegionInfo(name)?.color ?? DEFAULT_TISSUE_COLOR;
  }
  return anatomicalTissueColors[name] ?? DEFAULT_TISSUE_COLOR;
}

function cloneMaterial(material: THREE.Material) {
  const cloned = material.clone();

  if (cloned instanceof THREE.MeshStandardMaterial) {
    cloned.transparent = true;
    cloned.side = THREE.DoubleSide;
    cloned.depthWrite = cloned.opacity >= 0.75;
  }

  return cloned;
}

function BrainModel({
  mode,
  selectedNames,
  hiddenNames,
  hologram,
  isolation,
  referenceStyle = false,
  arteries,
  onRegionSelect
}: {
  mode: ViewerMode;
  selectedNames: string[];
  hiddenNames: string[];
  hologram: boolean;
  isolation: number;
  referenceStyle?: boolean;
  arteries?: ArterialLayerProps;
  onRegionSelect: (name: string) => void;
}) {
  const gltf = useLoader(GLTFLoader, MODEL_PATHS[mode]);
  const arterialStudy = Boolean(arteries);
  const invalidate = useThree((state) => state.invalidate);
  const brainFactsTextures = useLoader(
    THREE.TextureLoader,
    BRAINFOCUS_TEXTURE_PATHS
  );
  const [hoveredMesh, setHoveredMesh] = useState<string | null>(null);
  const selectedSet = useMemo(() => new Set(selectedNames), [selectedNames]);
  const hiddenSet = useMemo(() => new Set(hiddenNames), [hiddenNames]);
  const anatomyTextureSets = useMemo(() => {
    brainFactsTextures.forEach((texture, index) => {
      texture.flipY = true;
      texture.anisotropy = 16;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.colorSpace = index % 2 === 0
        ? THREE.SRGBColorSpace
        : THREE.NoColorSpace;
      texture.needsUpdate = true;
    });

    return {
      cerebralLeft: {
        diffuse: brainFactsTextures[0],
        occlusion: brainFactsTextures[1]
      },
      cerebralRight: {
        diffuse: brainFactsTextures[2],
        occlusion: brainFactsTextures[3]
      },
      brainstem: {
        diffuse: brainFactsTextures[4],
        occlusion: brainFactsTextures[5]
      },
      external: {
        diffuse: brainFactsTextures[6],
        occlusion: brainFactsTextures[7]
      },
      basalganglia: {
        diffuse: brainFactsTextures[8],
        occlusion: brainFactsTextures[9]
      },
      limbic: {
        diffuse: brainFactsTextures[10],
        occlusion: brainFactsTextures[11]
      }
    } satisfies Record<
      BrainFactsTextureGroup,
      { diffuse: THREE.Texture; occlusion: THREE.Texture }
    >;
  }, [brainFactsTextures]);

  const normalizedScene = useMemo(() => {
    const object = gltf.scene.clone(true);

    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;

      if (arterialStudy) child.raycast = () => {};

      if (referenceStyle) {
        child.geometry = child.geometry.clone();
        const uv = child.geometry.getAttribute("uv");
        if (uv && !child.geometry.getAttribute("uv1")) {
          child.geometry.setAttribute("uv1", uv);
        }
      }

      const sourceMaterials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      const materials = sourceMaterials.map(cloneMaterial);
      const textureGroupName = anatomyTextureGroupByMesh[child.name];
      const textureSet = textureGroupName
        ? anatomyTextureSets[textureGroupName]
        : null;
      materials.forEach((material) => {
        if (!(material instanceof THREE.MeshStandardMaterial) || !textureSet) {
          return;
        }
        material.map = textureSet.diffuse;
        material.aoMap = textureSet.occlusion;
        material.aoMapIntensity = 0.35;
        material.color.set("#ffffff");
      });
      child.material = Array.isArray(child.material) ? materials : materials[0];
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.materialSnapshots = materials.map((material) => {
        const standard = material as THREE.MeshStandardMaterial;
        return {
          color: standard.color.clone(),
          emissive: standard.emissive.clone(),
          emissiveIntensity: standard.emissiveIntensity,
          opacity: standard.opacity,
          transparent: standard.transparent,
          depthWrite: standard.depthWrite
        } satisfies MaterialSnapshot;
      });
    });

    object.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(object);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 2.8 / (Math.max(size.x, size.y, size.z) || 1);
    const offset = center.multiplyScalar(-1);

    const meshBounds = new Map<string, THREE.Box3>();
    object.traverse((child) => {
      if (child instanceof THREE.Mesh) meshBounds.set(child.name, new THREE.Box3().setFromObject(child));
    });
    return { object, scale, offset, meshBounds };
  }, [anatomyTextureSets, gltf, referenceStyle, arterialStudy]);

  const visibleBounds = Array.from(normalizedScene.meshBounds.entries()).filter(([name]) => !hiddenSet.has(name));
  const isolatedBounds = !arterialStudy && referenceStyle && visibleBounds.length === 1 ? visibleBounds[0][1] : null;
  const isolatedSize = isolatedBounds?.getSize(new THREE.Vector3());
  const displayScale = isolatedSize ? 2.8 / Math.max(isolatedSize.x, isolatedSize.y, isolatedSize.z, 0.01) : normalizedScene.scale;
  const displayOffset = isolatedBounds ? isolatedBounds.getCenter(new THREE.Vector3()).negate() : normalizedScene.offset;

  useEffect(() => {
    const highlight = new THREE.Color(BRAIN_TISSUE_HIGHLIGHT);
    const hasSelection = selectedSet.size > 0;

    normalizedScene.object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      child.visible = !hiddenSet.has(child.name);
      if (arteries) child.visible = arteries.showBrain && (hemisphereNames.includes(child.name) || child.name === "Brain-cerebellum");
      if (!child.visible) return;

      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];
      const snapshots = child.userData.materialSnapshots as MaterialSnapshot[];
      const selected = selectedSet.has(child.name);
      const hovered = hoveredMesh === child.name;

      materials.forEach((material, index) => {
        if (!(material instanceof THREE.MeshStandardMaterial)) return;

        const base = snapshots[index];
        material.color.copy(base.color);
        material.emissive.copy(base.emissive);
        material.emissiveIntensity = base.emissiveIntensity;
        material.opacity = base.opacity;
        material.transparent = base.transparent;
        material.depthWrite = base.depthWrite;
        material.side = referenceStyle ? THREE.FrontSide : THREE.DoubleSide;
        material.color.set(
          referenceStyle && mode === "anatomy"
            ? "#ffffff"
            : getModelColor(child.name, mode)
        );
        material.emissive.set(BRAIN_TISSUE_EMISSIVE);
        material.emissiveIntensity = hologram ? 0.12 : 0.04;
        material.roughness = referenceStyle ? 0.6 : 0.76;
        material.metalness = 0;

        const defaultOpacity =
          mode === "vascular"
            ? hologram
              ? 0.42
              : 0.62
            : hologram
              ? 0.58
              : mode === "natural"
                ? 0.98
                : mode === "anatomy"
                  ? 1
                  : 0.94;
        const isolationRatio = Math.max(0, Math.min(isolation / 100, 1));
        const isolatedOpacity = Math.max(
          hologram ? 0.06 : 0.08,
          defaultOpacity * (1 - isolationRatio * 0.92)
        );
        material.opacity =
          hasSelection && !selected
            ? Math.min(defaultOpacity, isolatedOpacity)
            : defaultOpacity;
        material.transparent = material.opacity < 1;
        material.depthWrite = !hologram && material.opacity >= 0.75;

        if (referenceStyle && mode === "anatomy" && !selected) {
          material.color.set("#f3d8d4");
          material.emissive.set("#351a19");
          material.emissiveIntensity = 0.008;
          material.opacity = Math.max(0.055, material.opacity * 0.86);
          material.transparent = true;
          material.depthWrite = false;
        }

        if (selected) {
          if (referenceStyle && mode === "anatomy") {
            material.color.set("#ffffff");
            material.emissive.set("#321210");
            material.emissiveIntensity = 0.018;
            material.roughness = 0.58;
          } else {
            material.emissive.copy(highlight);
            material.emissiveIntensity = hologram ? 0.38 : 0.22;
          }
          material.opacity = hologram ? 0.78 : 1;
          material.transparent = hologram;
          material.depthWrite = !hologram;
        }

        if (hovered) {
          material.emissive.set(BRAIN_TISSUE_HIGHLIGHT);
          material.emissiveIntensity = hologram ? 0.32 : 0.18;
          material.opacity = Math.max(
            material.opacity,
            hologram ? 0.7 : 0.96
          );
        }

        // Anatomical study uses opaque surfaces and explicit hide/reveal controls.
        // Alpha-blended folded cortex cannot sort its triangles reliably.
        if (referenceStyle) {
          material.opacity = 1;
          material.transparent = false;
          material.depthWrite = true;
          material.side = THREE.FrontSide;
          material.color.set(selected ? "#70e1dd" : "#fffaf5");
          material.emissive.set(selected ? "#0f6b69" : "#000000");
          material.emissiveIntensity = selected ? 0.2 : 0;
          material.roughness = 0.72;
          material.flatShading = false;
          if (hovered) material.emissiveIntensity = 0.12;
        }
        if (arteries) {
          material.map = null;
          material.aoMap = null;
          material.color.set("#b9d5e1");
          material.emissive.set("#000000");
          material.opacity = 0.045;
          material.transparent = true;
          material.depthWrite = true;
        }
        material.needsUpdate = true;
      });
    });
    invalidate();
  }, [
    hoveredMesh,
    invalidate,
    hiddenSet,
    hologram,
    isolation,
    mode,
    normalizedScene,
    referenceStyle,
    arteries,
    selectedSet
  ]);

  useEffect(
    () => () => {
      document.body.style.cursor = "auto";
    },
    []
  );

  return (
    <group scale={displayScale}>
      {arteries && <group position={displayOffset.toArray()}><CerebralArteries {...arteries} /></group>}
      <primitive
        object={normalizedScene.object}
        position={displayOffset.toArray()}
        onClick={(event: {
          stopPropagation: () => void;
          object?: THREE.Object3D;
          intersections?: Array<{ object: THREE.Object3D }>;
        }) => {
          event.stopPropagation();
          const name = getClosestInteractiveRegion(
            event.intersections,
            event.object
          );
          if (name) onRegionSelect(name);
        }}
        onPointerOver={(event: {
          stopPropagation: () => void;
          object?: THREE.Object3D;
          intersections?: Array<{ object: THREE.Object3D }>;
        }) => {
          event.stopPropagation();
          const name = getClosestInteractiveRegion(
            event.intersections,
            event.object
          );
          if (name) {
            setHoveredMesh(name);
            document.body.style.cursor = "pointer";
          }
        }}
        onPointerOut={() => {
          setHoveredMesh(null);
          document.body.style.cursor = "auto";
        }}
      />
    </group>
  );
}

function ModelLoading() {
  return (
    <Html center>
      <div className="flex w-48 flex-col items-center gap-3 rounded-xl border border-ui-brand/20 bg-ui-surface p-4 text-center text-ui-brand backdrop-blur">
        <div className="size-8 animate-spin rounded-full border-2 border-ui-brand/25 border-t-med-cyan" />
        <span className="text-xs font-semibold">
          กำลังโหลดโมเดลสมอง 3 มิติ...
        </span>
      </div>
    </Html>
  );
}

function AtlasCamera({ view, zoomed, revision }: { view: BrainView; zoomed: boolean; revision: number }) {
  const { camera, size, invalidate } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const direction = brainViews.find((item) => item.id === view)!.direction;
    const distance = fitBrainDistance(size.width / size.height, camera.fov, zoomed);
    camera.up.set(0, 1, 0);
    camera.position.copy(new THREE.Vector3(...direction).normalize().multiplyScalar(distance));
    camera.lookAt(0, 0, 0);
    controls.current?.target.set(0, 0, 0);
    controls.current?.update();
    invalidate();
  }, [camera, size.width, size.height, view, zoomed, revision, invalidate]);
  return <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={2.2} maxDistance={14} enableDamping dampingFactor={0.1} />;
}

function BrainScene({
  mode,
  selectedNames,
  hiddenNames,
  hologram,
  isolation,
  referenceStyle = false,
  pauseRotation,
  atlasView = "oblique",
  atlasZoomed = false,
  atlasRevision = 0,
  arteries,
  onRegionSelect
}: {
  mode: ViewerMode;
  selectedNames: string[];
  hiddenNames: string[];
  hologram: boolean;
  isolation: number;
  referenceStyle?: boolean;
  pauseRotation: boolean;
  atlasView?: BrainView;
  atlasZoomed?: boolean;
  atlasRevision?: number;
  arteries?: ArterialLayerProps;
  onRegionSelect: (name: string) => void;
}) {
  return (
    <>
      <ambientLight intensity={referenceStyle ? 0.74 : 0.9} />
      <hemisphereLight args={[referenceStyle ? "#fffaf7" : "#e9fbff", referenceStyle ? "#9d7773" : "#17121f", referenceStyle ? 0.5 : 0.58]} />
      <directionalLight position={[3.5, 5, 4]} intensity={referenceStyle ? 2.4 : 1.3} castShadow />
      <directionalLight
        position={[-4, 1.5, 2]}
        intensity={referenceStyle ? 1.1 : 0.5}
        color={referenceStyle ? "#e6efff" : "#7edcff"}
      />
      {referenceStyle && (
        <directionalLight position={[0, -3, -4]} intensity={0.28} color="#b79a97" />
      )}

      <Suspense fallback={<ModelLoading />}>
        <BrainModel
          mode={mode}
          selectedNames={selectedNames}
          hiddenNames={hiddenNames}
          hologram={hologram}
          isolation={isolation}
          referenceStyle={referenceStyle}
          arteries={arteries}
          onRegionSelect={onRegionSelect}
        />
      </Suspense>

      {!referenceStyle && (
        <ContactShadows
          position={[0, -1.4, 0]}
          opacity={0.3}
          scale={4.5}
          blur={2.2}
          far={3}
        />
      )}
      {referenceStyle ? <AtlasCamera view={atlasView} zoomed={atlasZoomed} revision={atlasRevision} /> : <OrbitControls
        enablePan={false}
        minDistance={2.3}
        maxDistance={7}
        autoRotate={!pauseRotation && mode === "natural"}
        autoRotateSpeed={0.3}
        enableDamping
        dampingFactor={0.08}
      />}
    </>
  );
}

class ModelErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("Unable to render the 3D brain model.", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function selectedNamesForMode(
  mode: ViewerMode,
  selectedRegion: string | null,
  selectedId: TerritoryId
) {
  if (selectedRegion) return [selectedRegion];
  if (mode === "anatomy") return territoryToMeshes[selectedId];
  if (mode === "vascular") return territoryToVascularMeshes[selectedId];
  return [];
}

export function BrainFactsViewer({
  territories,
  selectedId,
  onSelect,
  compact = false
}: BrainFactsViewerProps) {
  const viewerRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<ViewerMode>(
    compact ? "lobes" : "anatomy"
  );
  const [selectedRegionState, setSelectedRegion] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isolation, setIsolation] = useState(0);
  const [atlasView, setAtlasView] = useState<BrainView>("oblique");
  const [exposure, setExposure] = useState<BrainExposure>("surface");
  const [arterialStudy, setArterialStudy] = useState(false);
  const [arteryId, setArteryId] = useState<string | null>(null);
  const [isolateArtery, setIsolateArtery] = useState(false);
  const [arteryBrain, setArteryBrain] = useState(true);
  const [arteryLayers, setArteryLayers] = useState<ArteryLayers>({ major: true, perforators: false });
  const [arteryView, setArteryView] = useState<BrainView>("oblique");
  const [viewerRevision, setViewerRevision] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [visibleAnatomyNames, setVisibleAnatomyNames] = useState(
    () => new Set(Object.keys(anatomyRegions))
  );
  const selected =
    territories.find((territory) => territory.id === selectedId) ??
    territories[0];
  const selectedRegionTerritory = selectedRegionState
    ? getRegionInfo(selectedRegionState)?.territoryId
    : undefined;
  // Preserve the user's raw selection, but expose it only while it is
  // compatible with the controlled territory. This avoids effect-driven
  // state resets and prevents stale regions from affecting rendered meshes.
  const selectedRegion =
    mode === "lobes" ||
    mode === "anatomy" ||
    !selectedRegionTerritory ||
    selectedRegionTerritory === selectedId
      ? selectedRegionState
      : null;
  const selectedNames = selectedNamesForMode(
    mode,
    selectedRegion,
    selectedId
  );
  const hiddenAnatomyNames =
    mode === "anatomy"
      ? Object.keys(anatomyRegions).filter(
          (name) => !visibleAnatomyNames.has(name)
        )
      : [];
  const displayRegionName =
    selectedRegion && !hiddenAnatomyNames.includes(selectedRegion)
      ? selectedRegion
      : selectedNames.find((name) => !hiddenAnatomyNames.includes(name));
  const selectedRegionInfo = getRegionInfo(
    displayRegionName
  );
  const searchableRegions = useMemo(() => {
    const regions = mode === "lobes" ? lobeRegions : anatomyRegions;
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    return Object.entries(regions).filter(([, info]) => {
      if (!normalizedQuery) return true;
      return `${info.labelThai} ${info.labelEnglish}`
        .toLocaleLowerCase()
        .includes(normalizedQuery);
    });
  }, [mode, searchQuery]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === viewerRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  if (!selected) return null;

  const handleRegionSelect = (name: string) => {
    setSelectedRegion(name || null);
    if (mode === "anatomy") {
      if (!name) {
        setExposure("surface");
        setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions)));
      } else if (!hemisphereNames.includes(name) && name !== "Brain-cerebellum") {
        setExposure("deep");
        setVisibleAnatomyNames(new Set(visibleStructures(Object.keys(anatomyRegions), "deep")));
      } else {
        setExposure("surface");
        setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions)));
      }
    }
    if (mode === "anatomy") {
      setVisibleAnatomyNames((current) => new Set(current).add(name));
    }
    const territoryId = getRegionInfo(name)?.territoryId;
    if (territoryId) onSelect(territoryId);
  };

  const resetViewer = () => {
    setSelectedRegion(null);
    setAtlasView("oblique");
    setExposure("surface");
    setSearchQuery("");
    setIsolation(0);
    setIsZoomed(false);
    setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions)));
    setViewerRevision((current) => current + 1);
  };

  const toggleFullscreen = async () => {
    if (!viewerRef.current) return;
    if (document.fullscreenElement === viewerRef.current) {
      await document.exitFullscreen();
    } else {
      await viewerRef.current.requestFullscreen();
    }
  };

  const saveSnapshot = () => {
    const canvas = viewerRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${selectedRegionInfo?.labelEnglish ?? "brain-anatomy"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const toggleAnatomyRegion = (name: string) => {
    setVisibleAnatomyNames((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
    if (selectedRegion === name) setSelectedRegion(null);
  };

  const activeRegionColor =
    selectedRegionInfo?.color ?? selected.color ?? DEFAULT_TISSUE_COLOR;

  if (!compact && mode === "anatomy" && arterialStudy) {
    const arteryProps: ArterialLayerProps = {
      selectedId: arteryId, isolated: isolateArtery, showBrain: arteryBrain, layers: arteryLayers,
      onSelect: (id) => {
        setArteryId(id || null);
        const artery = cerebralArteries.find((item) => item.id === id);
        if (artery) setArteryLayers((current) => ({ ...current, [artery.layer]: true }));
        if (!id) setIsolateArtery(false);
        const lesson = arteryTerritoryLessons[id];
        if (lesson && territories.some((territory) => territory.id === lesson)) onSelect(lesson);
      }
    };
    return <section ref={viewerRef} className="overflow-auto rounded-2xl border border-ui-border bg-ui-surface shadow-panel fullscreen:rounded-none" aria-label="แผนผังหลอดเลือดสมองสามมิติ">
      <ArterialWorkspace {...arteryProps} view={arteryView}
        onLayer={(layer) => {
          const selectedArtery = cerebralArteries.find((item) => item.id === arteryId);
          if (arteryLayers[layer] && selectedArtery?.layer === layer) { setArteryId(null); setIsolateArtery(false); }
          setArteryLayers((current) => ({ ...current, [layer]: !current[layer] }));
        }}
        onBack={() => setArterialStudy(false)}
        onBrain={() => setArteryBrain((value) => !value)}
        onIsolate={() => setIsolateArtery((value) => !value)}
        onView={(view) => { setArteryView(view); setViewerRevision((value) => value + 1); }}
        onReset={() => { setArteryId(null); setIsolateArtery(false); setArteryBrain(true); setArteryLayers({ major: true, perforators: false }); setArteryView("oblique"); setViewerRevision((value) => value + 1); }}
        onFullscreen={toggleFullscreen}>
        <ModelErrorBoundary fallback={<div role="alert" className="grid h-full place-items-center p-6 text-center text-ui-text">ไม่สามารถแสดงโมเดลหลอดเลือดได้ กรุณาเปิด WebGL แล้วโหลดหน้าใหม่</div>}>
          <Canvas camera={{ position: [4, 1.4, 6], fov: 36 }} gl={{ antialias: true, alpha: true }} dpr={[1, 1.75]} frameloop="demand">
            <BrainScene mode="anatomy" selectedNames={[]} hiddenNames={[]} hologram={false} isolation={0} referenceStyle pauseRotation atlasView={arteryView} atlasRevision={viewerRevision} onRegionSelect={() => {}} arteries={arteryProps} />
          </Canvas>
        </ModelErrorBoundary>
      </ArterialWorkspace>
    </section>;
  }

  if (!compact && mode === "anatomy") {
    const focusedName = selectedRegion;
    const focusedInfo = getRegionInfo(focusedName);
    const regions = Object.fromEntries(Object.keys(anatomyRegions).map((name) => [name, getRegionInfo(name)!]));
    return (
      <section ref={viewerRef} className="overflow-auto rounded-2xl border border-ui-border bg-ui-surface shadow-panel fullscreen:rounded-none" aria-label="แผนที่กายวิภาคสมองสามมิติ">
        <AnatomyWorkspace
          regions={regions} selectedName={focusedName} selectedInfo={focusedInfo}
          visibleNames={visibleAnatomyNames} view={atlasView} exposure={exposure} zoomed={isZoomed}
          onSelect={handleRegionSelect}
          onView={(view) => { setAtlasView(view); setViewerRevision((value) => value + 1); }}
          onExposure={(next) => {
            setExposure(next);
            setVisibleAnatomyNames(new Set(visibleStructures(Object.keys(anatomyRegions), next)));
            setSelectedRegion(null);
            setAtlasView(next === "open-left" ? "left" : next === "open-right" ? "right" : "oblique");
            setViewerRevision((value) => value + 1);
          }}
          onToggle={toggleAnatomyRegion}
          onIsolate={() => { if (focusedName) setVisibleAnatomyNames(new Set([focusedName])); }}
          onReset={resetViewer} onZoom={() => setIsZoomed((value) => !value)}
          onSnapshot={saveSnapshot} onFullscreen={toggleFullscreen}
          onArteries={() => setArterialStudy(true)}
          onMode={(next) => { setMode(next); setSelectedRegion(null); setSearchQuery(""); }}
        >
          <ModelErrorBoundary fallback={<div className="grid h-full place-items-center p-6 text-center text-slate-700">ไม่สามารถแสดงโมเดลได้ กรุณาเปิด WebGL แล้วโหลดหน้าใหม่</div>}>
            <Canvas camera={{ position: [4, 1.4, 6], fov: 36 }} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} dpr={[1, 1.75]} frameloop="demand">
              <BrainScene mode="anatomy" selectedNames={focusedName ? [focusedName] : []} hiddenNames={hiddenAnatomyNames} hologram={false} isolation={0} referenceStyle pauseRotation atlasView={atlasView} atlasZoomed={isZoomed} atlasRevision={viewerRevision} onRegionSelect={handleRegionSelect} />
            </Canvas>
          </ModelErrorBoundary>
        </AnatomyWorkspace>
      </section>
    );
  }

  if (!compact) {
    return (
      <section
        ref={viewerRef}
        className="relative overflow-auto rounded-[1.75rem] border border-ui-brand/20 bg-ui-surface p-3 shadow-glow sm:p-4 fullscreen:rounded-none fullscreen:border-0 fullscreen:p-5"
        aria-label="Interactive 3D brain atlas"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ui-brand/70 to-transparent" />

        <div className="relative z-10 mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-ui-border bg-ui-surface p-1.5 sm:grid-cols-4">
          {VIEWER_MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                setSelectedRegion(null);
                setSearchQuery("");
              }}
              aria-pressed={mode === item.id}
              className={cn(
                "rounded-xl border px-2 py-2 text-center transition",
                mode === item.id
                  ? "border-ui-brand/45 bg-ui-brand/15 text-ui-heading shadow-glow"
                  : "border-transparent text-ui-subtle hover:border-ui-border hover:bg-ui-muted hover:text-ui-text"
              )}
            >
              <span className="block text-xs font-semibold">
                {item.id === "natural"
                  ? "สีเนื้อสมอง"
                  : item.id === "lobes"
                    ? "กลีบสมอง"
                    : item.id === "anatomy"
                      ? "กายวิภาค"
                      : "หลอดเลือด"}
              </span>
              <span className="mt-0.5 block text-[9px] uppercase tracking-[0.14em] opacity-70">
                {item.labelEnglish}
              </span>
            </button>
          ))}
        </div>

        <div className="relative z-20 mb-3 flex flex-col gap-2 rounded-2xl border border-ui-border bg-ui-surface p-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden />
            <label htmlFor="brain-structure-search" className="sr-only">ค้นหาโครงสร้างสมอง</label>
            <input
              id="brain-structure-search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={mode === "lobes" ? "ค้นหากลีบสมอง..." : "ค้นหาโครงสร้าง เช่น Midbrain, Thalamus..."}
              className="h-10 w-full rounded-xl border border-ui-border bg-ui-muted pl-9 pr-9 text-sm text-ui-heading outline-none transition placeholder:text-slate-500 focus:border-ui-brand/45 focus:ring-2 focus:ring-ui-brand/10"
            />
            {searchQuery && (
              <>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-ui-muted hover:text-ui-heading"
                  aria-label="ล้างคำค้นหา"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
                <div className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-40 max-h-64 overflow-auto rounded-xl border border-ui-border bg-ui-surface p-1.5 shadow-2xl backdrop-blur-xl">
                  {searchableRegions.length ? searchableRegions.map(([name, info]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        handleRegionSelect(name);
                        setSearchQuery("");
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-ui-muted"
                    >
                      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: info.color }} aria-hidden />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-ui-heading">{info.labelThai}</span>
                        <span className="block truncate text-[10px] text-ui-subtle">{info.labelEnglish}</span>
                      </span>
                    </button>
                  )) : (
                    <p className="px-3 py-4 text-center text-xs text-slate-500">ไม่พบโครงสร้างที่ค้นหา</p>
                  )}
                </div>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={resetViewer}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-ui-border bg-ui-muted px-3 text-xs font-semibold text-ui-text transition hover:border-ui-border hover:bg-ui-muted sm:flex-none"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              เริ่มใหม่
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-ui-brand/25 bg-ui-brand/10 px-3 text-xs font-semibold text-ui-brand transition hover:border-ui-brand/45 sm:flex-none"
            >
              <Maximize2 className="size-3.5" aria-hidden />
              {isFullscreen ? "ออกจากเต็มจอ" : "เต็มจอ"}
            </button>
          </div>
        </div>

        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-ui-border bg-[radial-gradient(circle_at_50%_35%,rgba(65,105,125,0.17),rgba(2,8,18,0.72)_66%)]">
            <div className="relative h-[540px] min-h-[440px] w-full">
              <ModelErrorBoundary
                key={`${mode}-${viewerRevision}`}
                fallback={
                  <div className="flex h-full items-center justify-center p-6 text-center">
                    <div>
                      <p className="font-semibold text-rose-700">ไม่สามารถแสดงโมเดลสมอง 3 มิติได้</p>
                      <p className="mt-2 text-xs leading-5 text-ui-text">กรุณาเปิดใช้งาน WebGL แล้วลองโหลดหน้าอีกครั้ง</p>
                    </div>
                  </div>
                }
              >
                <Canvas
                  shadows
                  camera={{ position: [0, 0.15, 4.2], fov: 38 }}
                  gl={{ antialias: true, alpha: true }}
                  dpr={[1, 2]}
                  onPointerMissed={() => {
                    setSelectedRegion(null);
                    document.body.style.cursor = "auto";
                  }}
                >
                  <BrainScene
                    mode={mode}
                    selectedNames={selectedNames}
                    hiddenNames={hiddenAnatomyNames}
                    hologram={false}
                    isolation={isolation}
                    pauseRotation={selectedRegion !== null}
                    onRegionSelect={handleRegionSelect}
                  />
                </Canvas>
              </ModelErrorBoundary>

              <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-ui-border bg-ui-surface px-3 py-1.5 text-[10px] text-ui-text backdrop-blur">
                ลากเพื่อหมุน · เลื่อนเพื่อซูม · คลิกเพื่อเลือกชิ้นสมอง
              </div>
              {selectedRegionInfo && (
                <div className="pointer-events-none absolute left-3 top-3 max-w-[70%] rounded-xl border border-ui-border bg-ui-surface px-3 py-2 backdrop-blur">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-ui-brand">Selected structure</p>
                  <p className="mt-0.5 truncate text-xs font-semibold text-ui-heading">{selectedRegionInfo.labelThai}</p>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-ui-border p-2.5" aria-label="Color legend">
              {modeLegends[mode].map((item) => (
                <div key={item.label} className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-muted px-2.5 py-1 text-[9px] font-medium text-ui-text">
                  <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} aria-hidden />
                  {item.label}
                </div>
              ))}
            </div>
          </div>

          <aside className="flex min-w-0 flex-col rounded-2xl border border-ui-border bg-ui-surface p-4" aria-label="ข้อมูลโครงสร้างสมอง">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-ui-brand">
                  <Brain className="size-3.5" aria-hidden />
                  {selectedRegionInfo?.group ?? "Brain anatomy"}
                </div>
                <h2 className="mt-2 text-xl font-semibold leading-tight text-ui-heading">{selectedRegionInfo?.labelThai ?? selected.titleThai}</h2>
                <p className="mt-1 text-xs text-ui-subtle">{selectedRegionInfo?.labelEnglish ?? selected.shortLabel}</p>
              </div>
              <span className="mt-1 size-4 shrink-0 rounded-full border border-ui-border shadow-[0_0_16px_currentColor]" style={{ backgroundColor: activeRegionColor, color: activeRegionColor }} aria-hidden />
            </div>

            <div className="mt-4 space-y-3 text-xs leading-5 text-ui-text">
              <div>
                <p className="font-semibold text-ui-heading">ตำแหน่ง</p>
                <p>{selectedRegionInfo?.descriptionThai ?? "เลือกโครงสร้างจากโมเดลหรือช่องค้นหาเพื่อดูตำแหน่งและหน้าที่"}</p>
              </div>
              {selectedRegionInfo?.functionThai && (
                <div>
                  <p className="font-semibold text-ui-heading">หน้าที่สำคัญ</p>
                  <p>{selectedRegionInfo.functionThai}</p>
                </div>
              )}
              {selectedRegionInfo?.clinicalThai && (
                <div className="rounded-xl border border-amber-300/15 bg-amber-300/[0.05] p-3">
                  <p className="font-semibold text-amber-800">ความเชื่อมโยงทางคลินิก</p>
                  <p className="mt-0.5 text-ui-text">{selectedRegionInfo.clinicalThai}</p>
                </div>
              )}
            </div>

            <div className="mt-auto pt-5">
              <div className="rounded-xl border border-ui-border bg-ui-muted p-3">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="structure-isolation" className="text-xs font-semibold text-ui-heading">แยกชิ้นส่วน (Structure isolation)</label>
                  <span className="text-[10px] font-semibold text-ui-brand">{isolation}%</span>
                </div>
                <input
                  id="structure-isolation"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={isolation}
                  onChange={(event) => setIsolation(Number(event.target.value))}
                  className="mt-3 w-full accent-ui-brand"
                />
                <div className="mt-1 flex justify-between text-[9px] text-slate-500">
                  <span>เห็นทุกส่วนชัด</span>
                  <span>เน้นเฉพาะส่วนที่เลือก</span>
                </div>
              </div>

              {displayRegionName && mode === "anatomy" && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRegion(displayRegionName);
                      setVisibleAnatomyNames(new Set([displayRegionName]));
                      setIsolation(100);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ui-brand/25 bg-ui-brand/10 px-3 py-2 text-[10px] font-semibold text-ui-brand transition hover:border-ui-brand/45"
                  >
                    <Focus className="size-3.5" aria-hidden />
                    แสดงชิ้นนี้ชิ้นเดียว
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAnatomyRegion(displayRegionName)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ui-border bg-ui-muted px-3 py-2 text-[10px] font-semibold text-ui-text transition hover:border-ui-border"
                  >
                    {visibleAnatomyNames.has(displayRegionName) ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
                    {visibleAnatomyNames.has(displayRegionName) ? "ซ่อนชิ้นนี้" : "แสดงชิ้นนี้"}
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>

        {mode === "anatomy" && (
          <section className="mt-3 rounded-2xl border border-ui-border bg-ui-muted p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-ui-heading">เปิด–ปิดชิ้นส่วนกายวิภาค</p>
                <p className="mt-1 text-[10px] text-ui-subtle">ซ่อนสมองใหญ่เพื่อมองโครงสร้างส่วนลึก หรือเปิดเฉพาะชิ้นที่ต้องการเรียน</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions)))} className="rounded-lg border border-ui-border bg-ui-muted px-2.5 py-1.5 text-[10px] font-semibold text-ui-text transition hover:border-ui-brand/30">แสดงทั้งหมด</button>
                <button
                  type="button"
                  onClick={() => {
                    setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions).filter((name) => !name.includes("hemisphere"))));
                    setSelectedRegion("Brain-thalamus");
                  }}
                  className="rounded-lg border border-ui-brand/20 bg-ui-brand/10 px-2.5 py-1.5 text-[10px] font-semibold text-ui-brand transition hover:border-ui-brand/40"
                >
                  ดูโครงสร้างส่วนลึก
                </button>
                <button type="button" onClick={() => { setVisibleAnatomyNames(new Set()); setSelectedRegion(null); }} className="rounded-lg border border-ui-border bg-ui-muted px-2.5 py-1.5 text-[10px] font-semibold text-ui-subtle transition hover:text-ui-heading">ซ่อนทั้งหมด</button>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
              {anatomyControlGroups.map((group) => (
                <div key={group.label} className="rounded-xl border border-ui-border bg-ui-muted p-2.5">
                  <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">{group.label}</p>
                  <div className="space-y-1">
                    {group.names.map((name) => {
                      const info = anatomyRegions[name];
                      const visible = visibleAnatomyNames.has(name);
                      const active = selectedRegion === name;
                      return (
                        <div key={name} className={cn("flex items-center rounded-lg border transition", active ? "border-ui-brand/35 bg-ui-brand/10" : "border-transparent bg-ui-muted")}>
                          <button type="button" onClick={() => handleRegionSelect(name)} className="min-w-0 flex-1 px-2 py-1.5 text-left">
                            <span className="block truncate text-[10px] font-semibold text-ui-text">{info.labelThai}</span>
                            <span className="block truncate text-[8px] text-slate-500">{info.labelEnglish}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleAnatomyRegion(name)}
                            className={cn("m-1 rounded-md p-1.5 transition", visible ? "text-ui-text hover:bg-ui-muted" : "text-slate-600 hover:text-ui-text")}
                            aria-label={`${visible ? "ซ่อน" : "แสดง"} ${info.labelThai}`}
                            aria-pressed={visible}
                          >
                            {visible ? <Eye className="size-3" aria-hidden /> : <EyeOff className="size-3" aria-hidden />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {mode === "lobes" && (
          <section className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(lobeRegions).map(([name, info]) => {
              const active = selectedRegion === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedRegion((current) => current === name ? null : name)}
                  aria-pressed={active}
                  className={cn("rounded-xl border px-3 py-2 text-left transition", active ? "bg-ui-muted text-ui-heading shadow-glow" : "border-ui-border bg-ui-muted text-ui-text hover:border-ui-border")}
                  style={active ? { borderColor: info.color } : undefined}
                >
                  <span className="flex items-center gap-2 text-[11px] font-semibold"><span className="size-2.5 rounded-full" style={{ backgroundColor: info.color }} aria-hidden />{info.labelThai}</span>
                  <span className="mt-1 block pl-[18px] text-[9px] text-slate-500">{info.labelEnglish}</span>
                </button>
              );
            })}
          </section>
        )}

        {(mode === "anatomy" || mode === "vascular") && (
          <div className="mt-3 flex flex-wrap gap-1.5 px-1" aria-label="เลือกเขตหลอดเลือดสมอง">
            {territories.map((territory) => {
              const isSelected = territory.id === selectedId;
              return (
                <button
                  key={territory.id}
                  type="button"
                  onClick={() => { setSelectedRegion(null); onSelect(territory.id); }}
                  aria-pressed={isSelected}
                  className={cn("rounded-full border px-2 py-1 text-[10px] font-semibold transition", isSelected ? "text-ui-heading shadow-glow" : "border-ui-border text-ui-subtle hover:border-ui-border hover:text-ui-text")}
                  style={isSelected ? { borderColor: territory.color, backgroundColor: `${territory.color}20` } : undefined}
                >
                  <span className="mr-1 inline-block size-1.5 rounded-full" style={{ backgroundColor: territory.color }} aria-hidden />
                  {territory.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-col gap-1 border-t border-ui-border px-1 pt-3 text-[9px] leading-4 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>เพื่อการเรียนกายวิภาค ไม่ใช้แทนภาพวินิจฉัยหรือคำวินิจฉัยเฉพาะผู้ป่วย</p>
          <a href="https://www.brainfacts.org/3d-brain" target="_blank" rel="noreferrer" className="text-ui-brand hover:text-ui-brand hover:underline">
            3D anatomy reference: BrainFacts.org / Society for Neuroscience
          </a>
        </div>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[1.75rem] border border-ui-brand/20 bg-ui-surface shadow-glow",
        compact ? "p-2" : "p-3 sm:p-4"
      )}
      aria-label="Interactive 3D brain atlas"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ui-brand/70 to-transparent" />

      <div className="relative z-10 mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-ui-border bg-ui-surface p-1.5 sm:grid-cols-4">
        {VIEWER_MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMode(item.id);
              setSelectedRegion(null);
            }}
            aria-pressed={mode === item.id}
            className={cn(
              "rounded-xl border px-2 py-2 text-center transition",
              mode === item.id
                ? "border-ui-brand/45 bg-ui-brand/15 text-ui-heading shadow-glow"
                : "border-transparent text-ui-subtle hover:border-ui-border hover:bg-ui-muted hover:text-ui-text"
            )}
          >
            <span className="block text-xs font-semibold">
              {item.labelThai}
            </span>
            <span className="mt-0.5 block text-[9px] uppercase tracking-[0.14em] opacity-70">
              {item.labelEnglish}
            </span>
          </button>
        ))}
      </div>

      <div
        className={cn(
          "relative w-full",
          compact ? "h-[320px]" : "h-[460px]"
        )}
      >
        <ModelErrorBoundary
          key={mode}
          fallback={
            <div className="flex h-full items-center justify-center rounded-2xl border border-rose-400/20 bg-rose-500/[0.06] p-6 text-center">
              <div>
                <p className="font-semibold text-rose-700">
                  ไม่สามารถแสดงโมเดลสมอง 3 มิติได้
                </p>
                <p className="mt-2 text-xs leading-5 text-ui-text">
                  กรุณาตรวจว่าเบราว์เซอร์เปิดใช้งาน WebGL แล้วลองโหลดหน้าอีกครั้ง
                </p>
              </div>
            </div>
          }
        >
          <Canvas
            key={mode}
            shadows
            camera={{ position: [0, 0.15, 4.2], fov: 38 }}
            gl={{ antialias: true, alpha: true }}
            dpr={[1, 2]}
            onPointerMissed={() => {
              setSelectedRegion(null);
              document.body.style.cursor = "auto";
            }}
          >
            <BrainScene
              mode={mode}
              selectedNames={selectedNames}
              hiddenNames={hiddenAnatomyNames}
              hologram={compact}
              isolation={isolation}
              pauseRotation={selectedRegion !== null}
              onRegionSelect={handleRegionSelect}
            />
          </Canvas>
        </ModelErrorBoundary>

        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-ui-border bg-ui-surface px-3 py-1.5 text-[11px] text-ui-text backdrop-blur">
          ลากเพื่อหมุน · scroll เพื่อซูม · คลิกชิ้นสมอง (ชื่อจะแสดงด้านล่าง)
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">
            {selectedRegionInfo ? "Selected region" : "Selected territory"}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ui-heading">
            {selectedRegionInfo?.labelThai ?? selected.titleThai}{" "}
            <span className="text-sm text-ui-text">
              (
              {selectedRegionInfo?.labelEnglish ?? selected.shortLabel})
            </span>
          </h2>
        </div>
        <div className="rounded-full border border-med-artery/25 bg-med-artery/10 px-3 py-1 text-xs font-semibold text-rose-700">
          {VIEWER_MODES.find((item) => item.id === mode)?.labelEnglish} mode
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 px-1" aria-label="Color legend">
        {modeLegends[mode].map((item) => (
          <div
            key={item.label}
            className="inline-flex items-center gap-1.5 rounded-full border border-ui-border bg-ui-muted px-2.5 py-1 text-[10px] font-medium text-ui-text"
          >
            <span
              className="size-2 rounded-full shadow-sm"
              style={{ backgroundColor: item.color }}
              aria-hidden
            />
            {item.label}
          </div>
        ))}
      </div>

      {mode === "lobes" && (
        <section className="mt-4 rounded-2xl border border-ui-border bg-ui-muted p-3">
          <div>
            <p className="text-xs font-semibold text-ui-heading">
              เลือกกลีบสมองจากรายการ
            </p>
            <p className="mt-1 text-[10px] text-ui-subtle">
              เลือกซ้าย–ขวาได้โดยไม่ใช้ป้ายลอยบังโมเดล คลิกซ้ำเพื่อยกเลิก
            </p>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(lobeRegions).map(([name, info]) => {
              const active = selectedRegion === name;
              const color = lobeTissueColors[name] ?? DEFAULT_TISSUE_COLOR;

              return (
                <button
                  key={name}
                  type="button"
                  onClick={() =>
                    setSelectedRegion((current) =>
                      current === name ? null : name
                    )
                  }
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition",
                    active
                      ? "bg-ui-muted text-ui-heading shadow-glow"
                      : "border-ui-border bg-ui-muted text-ui-text hover:border-ui-border hover:bg-ui-muted"
                  )}
                  style={active ? { borderColor: color } : undefined}
                >
                  <span className="flex items-center gap-2 text-[11px] font-semibold">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                      aria-hidden
                    />
                    {info.labelThai}
                  </span>
                  <span className="mt-1 block pl-[18px] text-[9px] text-slate-500">
                    {info.labelEnglish}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {mode === "anatomy" && (
        <section className="mt-4 rounded-2xl border border-ui-border bg-ui-muted p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-ui-heading">
                เปิด–ปิดชิ้นส่วนกายวิภาค
              </p>
              <p className="mt-1 text-[10px] text-ui-subtle">
                ซ่อน cerebral hemisphere เพื่อดูโครงสร้างส่วนลึกได้ชัดขึ้น
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setVisibleAnatomyNames(new Set(Object.keys(anatomyRegions)))
                }
                className="rounded-lg border border-ui-border bg-ui-muted px-2.5 py-1.5 text-[10px] font-semibold text-ui-text transition hover:border-ui-brand/30"
              >
                แสดงทั้งหมด
              </button>
              <button
                type="button"
                onClick={() => {
                  setVisibleAnatomyNames(
                    new Set(
                      Object.keys(anatomyRegions).filter(
                        (name) => !name.includes("hemisphere")
                      )
                    )
                  );
                  setSelectedRegion(null);
                }}
                className="rounded-lg border border-ui-brand/20 bg-ui-brand/10 px-2.5 py-1.5 text-[10px] font-semibold text-ui-brand transition hover:border-ui-brand/40"
              >
                Focus ส่วนลึก
              </button>
              <button
                type="button"
                onClick={() => {
                  setVisibleAnatomyNames(new Set());
                  setSelectedRegion(null);
                }}
                className="rounded-lg border border-ui-border bg-ui-muted px-2.5 py-1.5 text-[10px] font-semibold text-ui-subtle transition hover:border-ui-border hover:text-ui-heading"
              >
                ซ่อนทั้งหมด
              </button>
            </div>
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {anatomyControlGroups.map((group) => (
              <div
                key={group.label}
                className="rounded-xl border border-ui-border bg-ui-muted p-2.5"
              >
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.names.map((name) => {
                    const info = anatomyRegions[name];
                    const visible = visibleAnatomyNames.has(name);

                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleAnatomyRegion(name)}
                        aria-pressed={visible}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-medium transition",
                          visible
                            ? "border-ui-border bg-ui-muted text-ui-heading"
                            : "border-ui-border bg-ui-muted text-slate-600"
                        )}
                      >
                        {visible ? (
                          <Eye className="size-3" aria-hidden />
                        ) : (
                          <EyeOff className="size-3" aria-hidden />
                        )}
                        {info.labelThai}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {(mode === "anatomy" || mode === "vascular") && (
        <div className="mt-3 flex flex-wrap gap-1.5 px-1">
          {territories.map((territory) => {
            const isSelected = territory.id === selectedId;

            return (
              <button
                key={territory.id}
                type="button"
                onClick={() => {
                  setSelectedRegion(null);
                  onSelect(territory.id);
                }}
                aria-pressed={isSelected}
                className={cn(
                  "rounded-full border px-2 py-1 text-[10px] font-semibold transition",
                  isSelected
                    ? "text-ui-heading shadow-glow"
                    : "border-ui-border text-ui-subtle hover:border-ui-border hover:text-ui-text"
                )}
                style={
                  isSelected
                    ? {
                        borderColor: territory.color,
                        backgroundColor: `${territory.color}20`
                      }
                    : undefined
                }
              >
                <span
                  className="mr-1 inline-block size-1.5 rounded-full"
                  style={{ backgroundColor: territory.color }}
                  aria-hidden
                />
                {territory.shortLabel}
              </button>
            );
          })}
        </div>
      )}

      <p className="mt-3 px-1 text-[10px] leading-4 text-slate-500">
        {mode === "vascular" ? (
          <>
            ขอบเขตผิวสมองเป็นแผนที่เพื่อการศึกษาแบบย่อ
            ไม่ใช่ perfusion territory เฉพาะผู้ป่วย ·{" "}
            <a
              href="https://doi.org/10.1038/s41597-022-01923-0"
              target="_blank"
              rel="noreferrer"
              className="text-ui-brand hover:underline"
            >
              arterial atlas reference
            </a>
          </>
        ) : mode === "lobes" ? (
          "ใช้เฉดสีเนื้อสมองที่ใกล้กันแต่ต่างระดับ พร้อมเส้นขอบเพื่อแยกกลีบโดยไม่ใช้สีรุ้ง"
        ) : mode === "natural" ? (
          "ใช้โทนสีตามลักษณะเนื้อเยื่อ เช่น cortex, white matter, cerebellum และ brainstem เพื่อช่วยแยกโครงสร้าง"
        ) : (
          "ใช้สีเนื้อเยื่อจำลองตามชนิดโครงสร้าง แยกชิ้นด้วยเส้นขอบ และซ่อนผิวสมองเพื่อดูส่วนลึกได้"
        )}
      </p>
    </section>
  );
}
