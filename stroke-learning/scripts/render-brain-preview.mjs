/**
 * Lightweight orthographic QA renderer for generated brain-region GLBs.
 * It is intentionally dependency-light and does not require a browser/WebGL.
 *
 * Run:
 *   node scripts/render-brain-preview.mjs <output-directory>
 */
import { NodeIO } from "@gltf-transform/core";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const outputDirectory = process.argv[2] ?? "work/brain-previews";
const models = [
  ["anatomy", "public/models/brain_anatomy.glb"],
  ["lobes", "public/models/brain_lobes.glb"],
  ["vascular", "public/models/brain_vascular.glb"]
];
const views = {
  front: { horizontal: 0, vertical: 1, depth: 2 },
  lateral: { horizontal: 2, vertical: 1, depth: 0 }
};

function channel(value) {
  return Math.round(Math.max(0, Math.min(1, value)) * 255);
}

function colorForPrimitive(primitive) {
  const color = primitive.getMaterial()?.getBaseColorFactor() ?? [0.7, 0.7, 0.7, 1];
  return `rgba(${channel(color[0])},${channel(color[1])},${channel(color[2])},${color[3]})`;
}

function collectTriangles(document, view) {
  const triangles = [];

  for (const node of document.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const positions = primitive.getAttribute("POSITION")?.getArray();
      if (!positions) continue;
      const fill = colorForPrimitive(primitive);

      for (let offset = 0; offset < positions.length; offset += 9) {
        const points = [];
        let depth = 0;
        for (let corner = 0; corner < 3; corner++) {
          const start = offset + corner * 3;
          points.push([
            positions[start + view.horizontal],
            positions[start + view.vertical]
          ]);
          depth += positions[start + view.depth] / 3;
        }
        triangles.push({ points, depth, fill });
      }
    }
  }

  return triangles.sort((a, b) => a.depth - b.depth);
}

function renderSvg(triangles, title) {
  const width = 900;
  const height = 700;
  const margin = 55;
  const xs = triangles.flatMap((triangle) => triangle.points.map((point) => point[0]));
  const ys = triangles.flatMap((triangle) => triangle.points.map((point) => point[1]));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const scale = Math.min(
    (width - margin * 2) / (maxX - minX || 1),
    (height - margin * 2) / (maxY - minY || 1)
  );
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const project = ([x, y]) => [
    width / 2 + (x - centerX) * scale,
    height / 2 - (y - centerY) * scale
  ];
  const polygons = triangles
    .map((triangle) => {
      const points = triangle.points
        .map(project)
        .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
        .join(" ");
      return `<polygon points="${points}" fill="${triangle.fill}" stroke="${triangle.fill}" stroke-width="0.45"/>`;
    })
    .join("");

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#06121f"/>
      <text x="24" y="34" fill="#d9f6ff" font-family="Arial, sans-serif" font-size="19" font-weight="700">${title}</text>
      ${polygons}
    </svg>
  `);
}

await mkdir(outputDirectory, { recursive: true });

for (const [modelName, modelPath] of models) {
  const document = await new NodeIO().read(modelPath);
  for (const [viewName, view] of Object.entries(views)) {
    const svg = renderSvg(
      collectTriangles(document, view),
      `${modelName} · ${viewName}`
    );
    const outputPath = path.join(
      outputDirectory,
      `${modelName}-${viewName}.png`
    );
    await sharp(svg).png().toFile(outputPath);
    console.log(outputPath);
  }
}
