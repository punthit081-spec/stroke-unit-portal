import { describe, expect, it } from "vitest";
import { cerebralArteries, visibleArteries } from "@/data/cerebralArteries";

describe("cerebral artery schematic topology", () => {
  it("has a continuous network, including every cortical branch", () => {
    const graph = new Map<string, Set<string>>();
    cerebralArteries.forEach((artery) => artery.paths.forEach(({ points }) => points.forEach((point, index) => {
      const key = JSON.stringify(point);
      if (!graph.has(key)) graph.set(key, new Set());
      if (index > 0) {
        const previous = JSON.stringify(points[index - 1]);
        graph.get(key)!.add(previous);
        graph.get(previous)!.add(key);
      }
    })));
    const reached = new Set<string>();
    const queue = [graph.keys().next().value!];
    while (queue.length) {
      const point = queue.pop()!;
      if (reached.has(point)) continue;
      reached.add(point);
      graph.get(point)!.forEach((next) => queue.push(next));
    }
    expect(reached.size).toBe(graph.size);
  });

  it("connects communicating arteries to the appropriate bilateral branches", () => {
    const endpoints = (id: string) => {
      const points = cerebralArteries.find((artery) => artery.id === id)!.paths[0].points;
      return [points[0], points[points.length - 1]];
    };
    expect(endpoints("ACom")).toEqual([endpoints("ACA-R")[1], endpoints("ACA-L")[1]]);
    for (const side of ["L", "R"]) {
      const ica = cerebralArteries.find((artery) => artery.id === `ICA-${side}`)!.paths[0].points;
      const pcom = endpoints(`PCom-${side}`);
      expect(ica.slice(1, -1)).toContainEqual(pcom[0]);
      expect(pcom[0]).not.toEqual(endpoints(`ICA-${side}`)[1]);
      expect(pcom[1]).toEqual(endpoints(`PCA-${side}`)[1]);
      expect(endpoints(`VA-${side}`)[1]).toEqual(endpoints("BA")[0]);
      expect(endpoints(`PCA-${side}`)[0]).toEqual(endpoints("BA")[1]);
      expect(endpoints(`MCA-${side}`)[0]).toEqual(endpoints(`ICA-${side}`)[1]);
    }
  });

  it("attaches each perforator to its named parent on the same side", () => {
    const parents = { LSA: "MCA", TPA: "PCA", PP: "BA" };
    cerebralArteries.filter((artery) => artery.layer === "perforators").forEach((artery) => {
      const parent = cerebralArteries.find((item) => item.id === artery.parentId)!;
      expect(parent.group).toBe(parents[artery.group as keyof typeof parents]);
      expect(parent.side === "midline" || parent.side === artery.side).toBe(true);
      const parentPoints = parent.paths.flatMap((path) => path.points);
      artery.paths.forEach((path) => expect(parentPoints).toContainEqual(path.points[0]));
    });
  });

  it("keeps the pontine BA controls anterior and its perforators directed into the pons", () => {
    const ba = cerebralArteries.find((artery) => artery.id === "BA")!.paths[0].points;
    ba.slice(1, -1).forEach((point) => expect(point[2]).toBeGreaterThan(0.4));
    cerebralArteries.filter((artery) => artery.group === "PP").forEach((artery) => artery.paths.forEach((path) => {
      expect(path.points[path.points.length - 1][2]).toBeLessThan(path.points[0][2]);
    }));
  });

  it("excludes hidden layers even when a vessel is selected or isolated", () => {
    const major = { major: true, perforators: false };
    expect(visibleArteries(major).every((item) => item.layer === "major")).toBe(true);
    expect(visibleArteries(major, true, "LSA-L")).toEqual([]);
    expect(visibleArteries({ major: false, perforators: true }, true, "LSA-L").map((item) => item.id)).toEqual(["LSA-L"]);
    expect(visibleArteries({ major: false, perforators: false })).toEqual([]);
  });

  it("keeps anatomical left at positive X and right at negative X", () => {
    cerebralArteries.filter((artery) => artery.side !== "midline").forEach((artery) => {
      const sign = artery.side === "left" ? 1 : -1;
      expect(artery.labelPosition[0] * sign).toBeGreaterThan(0);
      artery.paths.forEach((path) => path.points.forEach(([x]) => expect(x * sign).toBeGreaterThanOrEqual(0)));
    });
  });
});
