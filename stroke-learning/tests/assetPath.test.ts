import { afterEach, describe, expect, it, vi } from "vitest";
import { assetPath } from "@/lib/assetPath";

afterEach(() => vi.unstubAllEnvs());
describe("public asset paths", () => {
  it("keeps standalone hosting at the root", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "");
    expect(assetPath("/models/brain.glb")).toBe("/models/brain.glb");
  });
  it("prefixes models and CT images for the ward portal", () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/learning");
    expect(assetPath("/models/brain.glb")).toBe("/learning/models/brain.glb");
    expect(assetPath("/ct-learning/axial/brain/001.webp")).toBe("/learning/ct-learning/axial/brain/001.webp");
  });
});
