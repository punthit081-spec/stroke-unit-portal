import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import corticalManifest from "../public/models/specialist-v2/cortical-surface-manifest.json";
import { corticalStudyLandmarks } from "../components/brain/CorticalSurfaceModel";

describe("Detailed cortical surface for teaching", () => {
  it("pins the separate CC BY-SA anatomical asset without merging incompatible coordinates", () => {
    const model = readFileSync(join(process.cwd(), "public/models/specialist-v2", corticalManifest.asset));
    expect(createHash("sha256").update(model).digest("hex")).toBe(corticalManifest.sha256);
    expect(corticalManifest.license).toBe("CC BY-SA 4.0");
    expect(corticalManifest.clinicalReview).toBe("required");
    expect(corticalManifest.notRegisteredTo).toBe("allen-human-brain-v1.4.glb");
    expect(corticalManifest.meshCount).toBeGreaterThan(100);
    expect(corticalManifest.triangles).toBeGreaterThan(200000);
  });

  it("has stable left/right surface names and valid teaching landmark mesh IDs", () => {
    const items = corticalManifest.structures;
    expect(items).toHaveLength(corticalManifest.meshCount);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    expect(items.filter((x) => x.side === "left").length).toBeGreaterThan(50);
    expect(items.filter((x) => x.side === "right").length).toBeGreaterThan(50);
    const ids = new Set(items.map((x) => x.id));
    const source = readFileSync(join(process.cwd(), "components/brain/CorticalSurfaceModel.tsx"),"utf8");
    for (const landmark of corticalStudyLandmarks) {
      expect(ids.has(landmark.id)).toBe(true);
      expect(landmark.prompt.length).toBeGreaterThan(15);
      expect(landmark.question.length).toBeGreaterThan(15);
      expect(source).not.toMatch(/\?{4,}/);
    }
  });
});
