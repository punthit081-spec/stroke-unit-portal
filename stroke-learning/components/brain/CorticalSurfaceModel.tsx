"use client";

import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";
import { assetPath } from "@/lib/assetPath";
import corticalManifest from "@/public/models/specialist-v2/cortical-surface-manifest.json";

export type CorticalRegion = (typeof corticalManifest.structures)[number];
export const corticalRegions: CorticalRegion[] = corticalManifest.structures;
export const corticalRegionMap = new Map(corticalRegions.map((r) => [r.id, r]));

type Hemisphere = "both" | "left" | "right";
interface Props {
  laterality: Hemisphere;
  selectedId: string | null;
  isolateSelected: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

const MODEL_PATH = assetPath("/models/specialist-v2/cortical-surface-zanatomy.glb");
const NORMAL_TISSUE = "#bb8b87";
const SULCAL_TISSUE = "#af817e";

export function CorticalSurfaceModel({ laterality, selectedId, isolateSelected, onSelect, onHover }: Props) {
  const gltf = useLoader(GLTFLoader, MODEL_PATH);
  const normalized = useMemo(() => {
    const obj = gltf.scene.clone(true);
    const byId = new Map<string, THREE.Mesh>();
    obj.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      byId.set(item.name, item);
      const isSulcalMesh = corticalRegionMap.get(item.name)?.category === "sulcus";
      // Material change is cosmetic; no fake grooves, vessels or structural alterations.
      item.material = new THREE.MeshPhysicalMaterial({
        color: isSulcalMesh ? SULCAL_TISSUE : NORMAL_TISSUE,
        roughness: 0.78,
        metalness: 0,
        clearcoat: 0.07,
        clearcoatRoughness: 0.84,
        sheen: 0.16,
        sheenColor: new THREE.Color("#b4938b"),
        side: THREE.DoubleSide
      });
      item.castShadow = false;
      item.receiveShadow = false;
    });
    const bounds = new THREE.Box3().setFromObject(obj);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    obj.position.sub(center);
    const scale = 3.45 / (Math.max(size.x, size.y, size.z) || 1);
    return { obj, byId, scale };
  }, [gltf]);

  useEffect(() => {
    normalized.byId.forEach((mesh, id) => {
      const region = corticalRegionMap.get(id);
      mesh.visible = (laterality === "both" || region?.side === laterality || region?.side === "midline") && (!isolateSelected || !selectedId || selectedId === id);
      const material = mesh.material as THREE.MeshPhysicalMaterial;
      const chosen = selectedId === id;
      material.color.set(chosen ? "#008f98" : region?.category === "sulcus" ? SULCAL_TISSUE : NORMAL_TISSUE);
      material.emissive.set(chosen ? "#0b464c" : "#000000");
      material.emissiveIntensity = chosen ? 0.15 : 0;
    });
  }, [normalized, selectedId, isolateSelected, laterality]);

  useEffect(() => () => {
    normalized.byId.forEach((mesh) => (mesh.material as THREE.Material).dispose());
  }, [normalized]);

  const handleSelect = (event: ThreeEvent<MouseEvent>) => {
    const id = event.object.name;
    if (event.object.visible && corticalRegionMap.has(id)) {
      event.stopPropagation();
      onSelect(id);
    }
  };
  const handleHover = (event: ThreeEvent<PointerEvent>) => {
    const id = event.object.name;
    onHover(event.object.visible && corticalRegionMap.has(id) ? id : null);
  };

  return <group scale={normalized.scale}>
    <primitive object={normalized.obj}
      onClick={handleSelect}
      onPointerMove={handleHover}
      onPointerOut={() => onHover(null)} />
  </group>;
}

export const corticalStudyLandmarks = [
  {
    id: "Central sulcus.l",
    title: "Central sulcus",
    prompt: "รอยแบ่งสำคัญระหว่าง precentral และ postcentral gyri",
    question: "ส่วนใดของร่องนี้อยู่ใกล้ primary motor cortex?"
  },
  {
    id: "Precentral gyrus.l",
    title: "Precentral gyrus",
    prompt: "บริเวณสำคัญของ motor cortex ทางด้านหน้าของ central sulcus",
    question: "เหตุใดรอยโรค motor cortex จึงทำให้เกิดความผิดปกติด้านตรงข้าม?"
  },
  {
    id: "Postcentral gyrus.l",
    title: "Postcentral gyrus",
    prompt: "สัมพันธ์กับ primary somatosensory cortex หลัง central sulcus",
    question: "อาการ sensory deficit เชื่อมกับตำแหน่งนี้อย่างไร?"
  },
  {
    id: "Calcarine sulcus.l",
    title: "Calcarine sulcus",
    prompt: "เป็น landmark ของบริเวณ visual cortex ด้าน medial occipital lobe",
    question: "รอยโรค visual cortex สัมพันธ์กับ visual field deficit อย่างไร?"
  }
] as const;
