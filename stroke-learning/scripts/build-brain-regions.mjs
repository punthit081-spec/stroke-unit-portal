/**
 * Build crisp lobe and educational vascular-region GLBs from the legacy
 * BrainFacts geometry shipped with this project.
 *
 * The old Three.js JSON format stores UVs per face vertex. The original
 * conversion path dropped those UVs, so the lobe alpha masks could not be
 * used. This script decodes the legacy face flags, assigns triangles using
 * the supplied masks, and exports compact region meshes.
 *
 * Run: node scripts/build-brain-regions.mjs
 */
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import path from "node:path";

const SOURCE_DIR = "public/models/brainfacts";
const OUTPUT_DIR = "public/models";

const LOBES = [
  { id: "frontal", label: "Frontal lobe", color: "#e76f83" },
  { id: "parietal", label: "Parietal lobe", color: "#39b9d4" },
  { id: "temporal", label: "Temporal lobe", color: "#e7a83e" },
  { id: "occipital", label: "Occipital lobe", color: "#8f7ae5" }
];

const VASCULAR = {
  ACA: { label: "Anterior cerebral artery", color: "#55d6a9" },
  MCA: { label: "Middle cerebral artery", color: "#f06f7d" },
  PCA: { label: "Posterior cerebral artery", color: "#8f7ae5" },
  VB: { label: "Vertebrobasilar system", color: "#e7a83e" }
};

const ANATOMY_REGIONS = [
  {
    id: "Brain-cerebral_hemisphere-left",
    label: "Left cerebral hemisphere",
    color: "#b9838d",
    opacity: 0.38
  },
  {
    id: "Brain-cerebral_hemisphere-right",
    label: "Right cerebral hemisphere",
    color: "#7896bc",
    opacity: 0.38
  },
  {
    id: "Brain-cerebellum",
    label: "Cerebellum",
    color: "#d9a85f"
  },
  {
    id: "Brain-brain_stem-midbrain",
    label: "Midbrain",
    color: "#a878bb"
  },
  {
    id: "Brain-brain_stem-pons",
    label: "Pons",
    color: "#9369a9"
  },
  {
    id: "Brain-brain_stem-medulla_oblongata",
    label: "Medulla oblongata",
    color: "#80609a"
  },
  {
    id: "Brain-thalamus",
    label: "Thalamus",
    color: "#49a9cc"
  },
  {
    id: "Brain-corpus_callosum",
    label: "Corpus callosum",
    color: "#da748d"
  },
  {
    id: "Brain-ventricles",
    label: "Ventricles",
    color: "#4daca2",
    opacity: 0.68
  },
  {
    id: "Brain-basal_ganglia-caudate_nucleus",
    label: "Caudate nucleus",
    color: "#da5b64"
  },
  {
    id: "Brain-basal_ganglia-putamen",
    label: "Putamen",
    color: "#e58d36"
  },
  {
    id: "Brain-basal_ganglia-globus_pallidus",
    label: "Globus pallidus",
    color: "#69a568"
  },
  {
    id: "Brain-basal_ganglia-substantia_nigra",
    label: "Substantia nigra",
    color: "#40444d"
  }
];

const DEEP_VASCULAR_GROUPS = [
  {
    id: "Corpus-callosum",
    file: "Brain-corpus_callosum",
    territory: "ACA"
  },
  {
    id: "Thalamus",
    file: "Brain-thalamus",
    territory: "PCA"
  },
  {
    id: "Caudate-nucleus",
    file: "Brain-basal_ganglia-caudate_nucleus",
    territory: "MCA"
  },
  {
    id: "Putamen",
    file: "Brain-basal_ganglia-putamen",
    territory: "MCA"
  },
  {
    id: "Globus-pallidus",
    file: "Brain-basal_ganglia-globus_pallidus",
    territory: "MCA"
  },
  {
    id: "Substantia-nigra",
    file: "Brain-basal_ganglia-substantia_nigra",
    territory: "VB"
  },
  {
    id: "Midbrain",
    file: "Brain-brain_stem-midbrain",
    territory: "VB"
  },
  {
    id: "Pons",
    file: "Brain-brain_stem-pons",
    territory: "VB"
  },
  {
    id: "Medulla",
    file: "Brain-brain_stem-medulla_oblongata",
    territory: "VB"
  },
  {
    id: "Cerebellum",
    file: "Brain-cerebellum",
    territory: "VB"
  }
];

function isBitSet(value, position) {
  return (value & (1 << position)) !== 0;
}

function readVector(source, index, size) {
  const offset = index * size;
  return source.slice(offset, offset + size);
}

async function readLegacyModel(name) {
  const filePath = path.join(SOURCE_DIR, `${name}.js`);
  const data = JSON.parse(await readFile(filePath, "utf8")).model;
  const faces = data.faces;
  const uvLayers = data.uvs ?? [];
  const triangles = [];
  let offset = 0;

  while (offset < faces.length) {
    const type = faces[offset++];
    const isQuad = isBitSet(type, 0);
    const hasMaterial = isBitSet(type, 1);
    const hasFaceUv = isBitSet(type, 2);
    const hasFaceVertexUv = isBitSet(type, 3);
    const hasFaceNormal = isBitSet(type, 4);
    const hasFaceVertexNormal = isBitSet(type, 5);
    const hasFaceColor = isBitSet(type, 6);
    const hasFaceVertexColor = isBitSet(type, 7);
    const vertexCount = isQuad ? 4 : 3;
    const vertexIndices = faces.slice(offset, offset + vertexCount);
    offset += vertexCount;

    if (hasMaterial) offset++;

    if (hasFaceUv) {
      for (let layer = 0; layer < uvLayers.length; layer++) offset++;
    }

    const faceVertexUvs = [];
    if (hasFaceVertexUv) {
      for (let layer = 0; layer < uvLayers.length; layer++) {
        faceVertexUvs[layer] = faces.slice(offset, offset + vertexCount);
        offset += vertexCount;
      }
    }

    let faceNormalIndex = null;
    if (hasFaceNormal) faceNormalIndex = faces[offset++];

    let vertexNormalIndices = null;
    if (hasFaceVertexNormal) {
      vertexNormalIndices = faces.slice(offset, offset + vertexCount);
      offset += vertexCount;
    }

    if (hasFaceColor) offset++;
    if (hasFaceVertexColor) offset += vertexCount;

    const triangleCorners = isQuad
      ? [
          [0, 1, 3],
          [1, 2, 3]
        ]
      : [[0, 1, 2]];

    for (const corners of triangleCorners) {
      const positions = [];
      const normals = [];
      const uvs = [];

      for (const corner of corners) {
        positions.push(...readVector(data.vertices, vertexIndices[corner], 3));

        const normalIndex =
          vertexNormalIndices?.[corner] ?? faceNormalIndex ?? vertexIndices[corner];
        normals.push(...readVector(data.normals, normalIndex, 3));

        const uvIndex = faceVertexUvs[0]?.[corner];
        if (uvIndex !== undefined) {
          uvs.push(...readVector(uvLayers[0], uvIndex, 2));
        }
      }

      triangles.push({ positions, normals, uvs });
    }
  }

  return triangles;
}

async function loadMask(side, lobe) {
  const filePath = path.join(
    SOURCE_DIR,
    "alphaMaps",
    `${side}_${lobe}_lobe.jpg`
  );
  const { data, info } = await sharp(filePath)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    data,
    width: info.width,
    height: info.height
  };
}

function maskValue(mask, u, v, flipY) {
  const x = Math.max(
    0,
    Math.min(mask.width - 1, Math.round(u * (mask.width - 1)))
  );
  const sourceV = flipY ? 1 - v : v;
  const y = Math.max(
    0,
    Math.min(mask.height - 1, Math.round(sourceV * (mask.height - 1)))
  );
  return mask.data[y * mask.width + x] / 255;
}

function triangleMaskScore(mask, triangle, flipY) {
  if (triangle.uvs.length !== 6) return 0;

  const points = [
    [triangle.uvs[0], triangle.uvs[1]],
    [triangle.uvs[2], triangle.uvs[3]],
    [triangle.uvs[4], triangle.uvs[5]],
    [
      (triangle.uvs[0] + triangle.uvs[2] + triangle.uvs[4]) / 3,
      (triangle.uvs[1] + triangle.uvs[3] + triangle.uvs[5]) / 3
    ]
  ];

  return (
    points.reduce(
      (total, [u, v]) => total + maskValue(mask, u, v, flipY),
      0
    ) / points.length
  );
}

function chooseMaskOrientation(triangles, masks) {
  const orientationScore = (flipY) =>
    triangles.reduce((total, triangle) => {
      const best = Math.max(
        ...LOBES.map(({ id }) =>
          triangleMaskScore(masks[id], triangle, flipY)
        )
      );
      return total + best;
    }, 0);

  const normalScore = orientationScore(false);
  const flippedScore = orientationScore(true);
  return {
    flipY: flippedScore > normalScore,
    normalScore,
    flippedScore
  };
}

function createRegionDocument(regions) {
  const document = new Document();
  const buffer = document.createBuffer("brain-regions");
  const scene = document.createScene("Brain regions");

  for (const region of regions) {
    if (!region.triangles.length) continue;

    const positions = [];
    const normals = [];
    const uvs = [];
    for (const triangle of region.triangles) {
      positions.push(...triangle.positions);
      normals.push(...triangle.normals);
      uvs.push(...triangle.uvs);
    }

    const positionAccessor = document
      .createAccessor(`${region.id}-positions`)
      .setType("VEC3")
      .setArray(new Float32Array(positions))
      .setBuffer(buffer);
    const normalAccessor = document
      .createAccessor(`${region.id}-normals`)
      .setType("VEC3")
      .setArray(new Float32Array(normals))
      .setBuffer(buffer);
    const uvAccessor =
      uvs.length === (positions.length / 3) * 2
        ? document
            .createAccessor(`${region.id}-uvs`)
            .setType("VEC2")
            .setArray(new Float32Array(uvs))
            .setBuffer(buffer)
        : null;
    const material = document
      .createMaterial(`${region.id}-material`)
      .setBaseColorFactor([
        parseInt(region.color.slice(1, 3), 16) / 255,
        parseInt(region.color.slice(3, 5), 16) / 255,
        parseInt(region.color.slice(5, 7), 16) / 255,
        region.opacity ?? 1
      ])
      .setMetallicFactor(0.02)
      .setRoughnessFactor(0.68)
      .setDoubleSided(true);
    if ((region.opacity ?? 1) < 1) material.setAlphaMode("BLEND");
    const primitive = document
      .createPrimitive()
      .setAttribute("POSITION", positionAccessor)
      .setAttribute("NORMAL", normalAccessor)
      .setMaterial(material);
    if (uvAccessor) primitive.setAttribute("TEXCOORD_0", uvAccessor);
    const mesh = document.createMesh(region.id).addPrimitive(primitive);
    const node = document
      .createNode(region.id)
      .setMesh(mesh)
      .setExtras({
        regionId: region.id,
        label: region.label,
        group: region.group,
        territory: region.territory ?? null
      });

    scene.addChild(node);
  }

  return document;
}

async function buildAnatomy() {
  const regions = [];

  for (const region of ANATOMY_REGIONS) {
    regions.push({
      ...region,
      group: "anatomy",
      triangles: await readLegacyModel(region.id)
    });
  }

  const outputPath = path.join(OUTPUT_DIR, "brain_anatomy.glb");
  await new NodeIO().write(outputPath, createRegionDocument(regions));
  console.log(`Wrote ${outputPath} (${regions.length} regions)`);
}

async function buildLobes() {
  const regions = [];

  for (const side of ["left", "right"]) {
    const triangles = await readLegacyModel(
      `Brain-cerebral_hemisphere-${side}`
    );
    const masks = Object.fromEntries(
      await Promise.all(
        LOBES.map(async ({ id }) => [id, await loadMask(side, id)])
      )
    );
    const orientation = chooseMaskOrientation(triangles, masks);
    const buckets = Object.fromEntries(LOBES.map(({ id }) => [id, []]));
    let lowConfidence = 0;

    for (const triangle of triangles) {
      const scores = LOBES.map(({ id }) => ({
        id,
        score: triangleMaskScore(
          masks[id],
          triangle,
          orientation.flipY
        )
      })).sort((a, b) => b.score - a.score);

      if (scores[0].score < 0.12) lowConfidence++;
      buckets[scores[0].id].push(triangle);
    }

    console.log(
      `${side}: mask flipY=${orientation.flipY}, scores=${orientation.normalScore.toFixed(
        1
      )}/${orientation.flippedScore.toFixed(1)}, low-confidence=${lowConfidence}`
    );

    for (const lobe of LOBES) {
      regions.push({
        id: `Lobe-${side}-${lobe.id}`,
        label: `${side === "left" ? "Left" : "Right"} ${lobe.label}`,
        group: "lobes",
        color: lobe.color,
        triangles: buckets[lobe.id]
      });
    }
  }

  const outputPath = path.join(OUTPUT_DIR, "brain_lobes.glb");
  await new NodeIO().write(outputPath, createRegionDocument(regions));
  console.log(`Wrote ${outputPath} (${regions.length} regions)`);
}

function classifyCorticalTerritory(triangle) {
  const x =
    (triangle.positions[0] +
      triangle.positions[3] +
      triangle.positions[6]) /
    3;
  const y =
    (triangle.positions[1] +
      triangle.positions[4] +
      triangle.positions[7]) /
    3;
  const z =
    (triangle.positions[2] +
      triangle.positions[5] +
      triangle.positions[8]) /
    3;

  // The source surface is oriented with posterior cortex toward negative Z.
  // These crisp partitions are an educational surface guide. The UI labels
  // them as atlas-style approximations, not patient-specific perfusion.
  if (z < -4.15) return "PCA";
  if (Math.abs(x) < 2.45 && y > 7.2 && z > -5.2) return "ACA";
  return "MCA";
}

async function buildVascular() {
  const regions = [];

  for (const side of ["left", "right"]) {
    const triangles = await readLegacyModel(
      `Brain-cerebral_hemisphere-${side}`
    );
    const buckets = { ACA: [], MCA: [], PCA: [] };

    for (const triangle of triangles) {
      buckets[classifyCorticalTerritory(triangle)].push(triangle);
    }

    for (const territory of ["ACA", "MCA", "PCA"]) {
      regions.push({
        id: `Vascular-${side}-${territory}`,
        label: `${side === "left" ? "Left" : "Right"} ${
          VASCULAR[territory].label
        }`,
        group: "vascular",
        territory,
        color: VASCULAR[territory].color,
        triangles: buckets[territory]
      });
    }
  }

  for (const deepRegion of DEEP_VASCULAR_GROUPS) {
    regions.push({
      id: `Vascular-${deepRegion.territory}-${deepRegion.id}`,
      label: `${deepRegion.id} · ${deepRegion.territory}`,
      group: "vascular",
      territory: deepRegion.territory,
      color: VASCULAR[deepRegion.territory].color,
      triangles: await readLegacyModel(deepRegion.file)
    });
  }

  const outputPath = path.join(OUTPUT_DIR, "brain_vascular.glb");
  await new NodeIO().write(outputPath, createRegionDocument(regions));
  console.log(`Wrote ${outputPath} (${regions.length} regions)`);
}

await buildAnatomy();
await buildLobes();
await buildVascular();
