import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import manifest from "../public/models/specialist-v2/manifest.json";
import { specialistAtlasGuides } from "../data/specialistAtlasGuides";

describe("Specialist Brain Atlas V2 data contract", () => {
  it("preserves readable Thai labels and rejects corrupted user interface strings", () => {
    const view = readFileSync(join(process.cwd(), "components/brain/SpecialistAtlas3D.tsx"), "utf8");
    expect(view).toContain("ผิวสมอง");
    expect(view).toContain("โครงสร้างภายใน");
    expect(view).toContain("ค้นหาโครงสร้างสมอง");
    expect(view).not.toMatch(/\?{4,}/);
  });
  it("pins third-party source bytes and licence", () => {
    const model = readFileSync(join(process.cwd(), "public/models/specialist-v2", manifest.asset));
    expect(createHash("sha256").update(model).digest("hex")).toBe(manifest.sha256);
    expect(manifest.source.license).toBe("CC BY 4.0");
    expect(manifest.clinicalReview).toBe("required");
    expect(manifest.arterialRegistration).toBe("not_available");
  });

  it("keeps unique, correctly typed and reproducible anatomical IDs", () => {
    expect(manifest.structureCount).toBeGreaterThan(250);
    expect(manifest.structures).toHaveLength(manifest.structureCount);
    expect(new Set(manifest.structures.map((r) => r.id)).size).toBe(manifest.structureCount);
    expect(manifest.totalTriangles).toBe(
      manifest.structures.reduce((count, part) => count + part.triangles, 0)
    );
    expect(manifest.totalTriangles).toBeGreaterThan(600_000);
    expect(manifest.ontologyMappedCount).toBe(manifest.structures.filter((part) => Boolean(part.ontologyId)).length);
    expect(manifest.ontologyMappedCount).toBeLessThan(manifest.structureCount);
    for (const part of manifest.structures) {
      expect(part.id.startsWith("Allen_") || part.id === "VH_M_optic_chiasm").toBe(true);
      expect(part.label.length).toBeGreaterThan(2);
      expect(["left", "right", "midline"]).toContain(part.side);
      expect(["cortex", "deepNuclei", "whiteMatter", "brainstem", "cerebellum", "ventricles", "other"]).toContain(part.group);
      expect(part.triangles).toBeGreaterThan(0);
    }
  });

  it("offers curated learning anchors that all resolve to real named atlas meshes", () => {
    const id = new Set(manifest.structures.map((r) => r.id));
    expect(specialistAtlasGuides.length).toBeGreaterThanOrEqual(4);
    for (const guide of specialistAtlasGuides) {
      expect(id.has(guide.meshId)).toBe(true);
      expect(["surface", "deep"]).toContain(guide.learningMode);
      expect(guide.location.length).toBeGreaterThan(20);
      expect(guide.role.length).toBeGreaterThan(20);
      expect(guide.clinicalCorrelation.length).toBeGreaterThan(30);
      expect(guide.reference.url.startsWith("https://www.ncbi.nlm.nih.gov/")).toBe(true);
    }
  });

  it("contains bilateral cortex and deep structures", () => {
    const id = new Set(manifest.structures.map((r) => r.id));
    for (const name of ["Allen_putamen_L", "Allen_putamen_R", "Allen_thalamus_L", "Allen_thalamus_R"]) {
      expect(id.has(name)).toBe(true);
    }
    expect(manifest.structures.some((r) => r.group === "cortex" && r.side === "left")).toBe(true);
    expect(manifest.structures.some((r) => r.group === "cortex" && r.side === "right")).toBe(true);
  });
});
