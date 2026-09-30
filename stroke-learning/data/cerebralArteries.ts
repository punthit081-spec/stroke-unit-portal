// Authored teaching schematic, not segmented angiography. Coordinates follow
// the bundled brain: +X = anatomical left, +Y = superior, +Z = anterior.
// Shape, diameter, symmetry and placement are illustrative, not patient data.
export type ArteryGroup = "ICA" | "ACA" | "MCA" | "PCA" | "VA" | "BA" | "ACom" | "PCom" | "LSA" | "TPA" | "PP";
export type ArteryLayer = "major" | "perforators";
export interface ArteryLayers { major: boolean; perforators: boolean }
export type Point3 = [number, number, number];
export interface ArteryPath { points: Point3[]; radius: number }
export interface CerebralArtery {
  id: string;
  group: ArteryGroup;
  label: string;
  english: string;
  side: "left" | "right" | "midline";
  layer: ArteryLayer;
  parentId?: string;
  paths: ArteryPath[];
  labelPosition: Point3;
}

export const arteryGroups: Record<ArteryGroup, { color: string; title: string; note: string }> = {
  ICA: { color: "#fb7185", title: "Internal carotid artery", note: "ติดตามปลาย ICA ไปยังแขนง ACA และ MCA" },
  ACA: { color: "#ffad66", title: "Anterior cerebral artery", note: "สังเกต A1 ที่เข้าหาแนวกึ่งกลาง และส่วนต่อที่ขึ้นไปตามด้านในของสมอง" },
  MCA: { color: "#f26b75", title: "Middle cerebral artery", note: "สังเกตแนวที่ออกด้านข้างจาก ICA และแขนงที่แผ่ไปทางผิวสมอง" },
  PCA: { color: "#71b7ff", title: "Posterior cerebral artery", note: "ติดตามจากปลาย basilar artery ไปทางด้านหลังของสมอง" },
  VA: { color: "#5ce0cf", title: "Vertebral artery", note: "สังเกตหลอดเลือดสองข้างที่มารวมกันเป็น basilar artery" },
  BA: { color: "#5ce0cf", title: "Basilar artery", note: "ติดตามแนวกึ่งกลางจากจุดรวมของ vertebral arteries ไปยัง PCA สองข้าง" },
  ACom: { color: "#c3a0ff", title: "Anterior communicating artery", note: "เส้นเชื่อมระหว่าง ACA ซ้ายและขวาที่ด้านหน้าของวงแหวน" },
  PCom: { color: "#c3a0ff", title: "Posterior communicating artery", note: "แยกจาก ICA ก่อนจุดแตกไป ACA/MCA แล้วเชื่อมกับ PCA ในแต่ละข้าง" },
  LSA: { color: "#f9a8d4", title: "Lateral lenticulostriate arteries", note: "ตัวอย่างแขนงจาก MCA ช่วง M1 ที่เจาะเข้าไปเลี้ยงบางส่วนของ basal ganglia และ internal capsule เป็นหลอดเลือดแดงขนาดเล็ก ไม่ใช่หลอดเลือดฝอย" },
  TPA: { color: "#a5b4fc", title: "Posterior thalamoperforating arteries", note: "ตัวอย่างแขนงจาก PCA ช่วง P1 ที่เข้าสู่บริเวณทาลามัสส่วนลึกและสมองส่วนกลาง จุดกำเนิดและจำนวนแขนงจริงมีความแปรผัน" },
  PP: { color: "#99f6e4", title: "Paramedian pontine branches", note: "ตัวอย่างแขนงจาก basilar ที่วิ่งย้อนเข้าด้านในของพอนส์ใกล้แนวกึ่งกลาง แสดงเฉพาะแขนงตัวอย่าง ไม่ใช่หลอดเลือดพอนส์ทั้งหมด" }
};

const path = (points: Point3[], radius: number): ArteryPath => ({ points, radius });
// Shared endpoints make the schematic an actual connected network.
const junction: Point3 = [0, 1.7, 0.4];
// +Z is anterior. Keep the BA anterior to the bundled pons/midbrain surface,
// whose most anterior vertices are approximately z=0.4 (not a registration).
const pontineOrigins: Point3[] = [[0, 2.5, 0.65], [0, 3.5, 0.95], [0, 4.5, 0.7]];
const basilarTip: Point3 = [0, 5.4, 0.7];
const pcomOrigin: Point3 = [2.5, 4.65, 3.2];
const icaTip: Point3 = [2.25, 5.3, 2.5];
const acomTip: Point3 = [0.4, 5.7, 4.0];
const pcomTip: Point3 = [2.0, 5.4, -0.2];
const m1Origin: Point3 = [3.8, 5.5, 2.6];
const p1Origin: Point3 = [0.9, 5.45, 0.55];

const bilateral = (group: ArteryGroup, paths: ArteryPath[], labelPosition: Point3, layer: ArteryLayer = "major", parent?: "MCA" | "PCA" | "BA"): CerebralArtery[] =>
  ([1, -1] as const).map((sign) => ({
    id: `${group}-${sign === 1 ? "L" : "R"}`,
    group,
    label: `${group} · ${sign === 1 ? "ซ้าย" : "ขวา"}`,
    english: `${sign === 1 ? "Left" : "Right"} ${arteryGroups[group].title.toLowerCase()}`,
    side: sign === 1 ? "left" : "right",
    layer,
    parentId: parent ? parent === "BA" ? "BA" : `${parent}-${sign === 1 ? "L" : "R"}` : undefined,
    paths: paths.map((item) => ({ ...item, points: item.points.map(([x, y, z]) => [x === 0 ? 0 : x * sign, y, z] as Point3) })),
    labelPosition: [labelPosition[0] * sign, labelPosition[1], labelPosition[2]]
  }));

export const cerebralArteries: CerebralArtery[] = [
  ...bilateral("ICA", [path([[2.7, -0.9, 2.1], [2.8, 1.2, 2.4], [2.0, 2.7, 1.8], [2.1, 3.3, 3.1], pcomOrigin, icaTip], 0.24)], [2.9, 2.5, 3.1]),
  ...bilateral("ACA", [
    path([icaTip, [1.65, 5.5, 3.4], acomTip], 0.15),
    path([acomTip, [0.4, 7.0, 5.0], [0.45, 9.4, 6.4], [0.5, 11.8, 6.1], [0.45, 13.1, 4.5], [0.5, 13.7, 1.2], [0.55, 13.3, -2.6], [0.6, 12.2, -5.3]], 0.125),
    path([[0.45, 9.4, 6.4], [0.8, 11.3, 7.1], [1.1, 13.1, 6.1], [1.2, 14.0, 4.2]], 0.065),
    path([[0.5, 13.7, 1.2], [1.3, 14.7, 1.0], [2.0, 15.0, -0.5]], 0.065)
  ], [0.5, 12.4, 5.9]),
  ...bilateral("MCA", [
    path([icaTip, m1Origin, [5.1, 6.3, 2.4], [6.0, 7.4, 1.9]], 0.19),
    path([[6.0, 7.4, 1.9], [6.5, 8.5, 3.4], [6.2, 9.8, 4.5], [5.6, 11.5, 4.0], [4.8, 12.7, 4.4]], 0.115),
    path([[6.2, 9.8, 4.5], [5.4, 9.6, 6.1], [4.2, 10.4, 7.0]], 0.07),
    path([[6.0, 7.4, 1.9], [7.0, 8.1, 0.0], [7.1, 9.8, -1.6], [6.4, 11.3, -1.0], [5.5, 12.8, -2.0]], 0.12),
    path([[7.1, 9.8, -1.6], [6.5, 10.2, -3.8], [5.4, 11.5, -4.5]], 0.075),
    path([[6.0, 7.4, 1.9], [6.6, 6.8, -0.1], [6.9, 7.0, -2.1], [6.2, 7.8, -4.5], [4.9, 8.5, -6.1]], 0.105)
  ], [6.9, 9.0, 1.0]),
  ...bilateral("PCA", [
    path([basilarTip, p1Origin, pcomTip], 0.17),
    path([pcomTip, [3.0, 5.2, -2.0], [3.6, 5.5, -4.3], [3.0, 6.5, -6.4], [2.0, 7.8, -8.0]], 0.13),
    path([[3.6, 5.5, -4.3], [4.9, 5.9, -5.0], [5.2, 7.0, -6.2], [4.4, 8.0, -7.5]], 0.075),
    path([[3.0, 6.5, -6.4], [2.0, 8.5, -7.0], [1.6, 10.2, -7.2]], 0.07)
  ], [3.2, 6.5, -6.4]),
  ...bilateral("PCom", [path([pcomOrigin, [2.35, 5.0, 1.8], [2.2, 5.25, 0.7], pcomTip], 0.10)], [2.3, 5.1, 1.4]),
  ...bilateral("VA", [path([[1.9, -2.0, -0.2], [1.7, -0.5, 0.1], [0.8, 0.9, 0.4], junction], 0.19)], [1.7, -0.6, 0.5]),
  { id: "BA", group: "BA", label: "BA · กึ่งกลาง", english: "Basilar artery", side: "midline", layer: "major", paths: [path([junction, ...pontineOrigins, basilarTip], 0.23)], labelPosition: [0, 3.4, 0.95] },
  { id: "ACom", group: "ACom", label: "ACom · เส้นเชื่อมด้านหน้า", english: "Anterior communicating artery", side: "midline", layer: "major", paths: [path([[-0.4, 5.7, 4], [0, 5.7, 4], acomTip], 0.10)], labelPosition: [0, 5.7, 4] },
  ...bilateral("LSA", [
    path([m1Origin, [3.3, 6.0, 2.5], [2.8, 7.0, 2.0], [2.2, 8.2, 1.4]], 0.065),
    path([m1Origin, [3.6, 6.3, 1.8], [3.0, 7.2, 0.9], [2.7, 8.4, 0.4]], 0.06),
    path([m1Origin, [3.9, 6.4, 1.4], [3.4, 7.2, 0.1], [3.0, 8.0, -0.9]], 0.055)
  ], [2.8, 7.5, 1.5], "perforators", "MCA"),
  ...bilateral("TPA", [
    path([p1Origin, [0.9, 6.0, 0.1], [1.1, 6.8, -0.6], [1.3, 7.8, -0.9]], 0.06),
    path([p1Origin, [1.2, 6.1, -0.5], [1.4, 6.8, -1.4], [1.8, 7.6, -1.7]], 0.055)
  ], [1.3, 7.1, -1.1], "perforators", "PCA"),
  ...bilateral("PP", pontineOrigins.map((origin) => path([origin, [0.3, origin[1], 0.2], [0.55, origin[1] + 0.1, -0.6], [0.65, origin[1] + 0.1, -1.2]], 0.06)), [0.7, 3.6, -0.8], "perforators", "BA")
];

export const arterySources = [
  { title: "NCBI: Circle of Willis", url: "https://www.ncbi.nlm.nih.gov/books/NBK534861/" },
  { title: "MRA study: anatomical variations", url: "https://pubmed.ncbi.nlm.nih.gov/30692833/" },
  { title: "Neuroangiography: ICA / PCom anatomy", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7224980/" },
  { title: "Lenticulostriate arteries: 3D angiography study", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7974073/" },
  { title: "Thalamoperforating arteries: cadaver study", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2817513/" },
  { title: "Pontine arteries: anatomical study", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10641037/" }
];

export function visibleArteries(layers: ArteryLayers, isolated = false, selectedId: string | null = null) {
  return cerebralArteries.filter((artery) => layers[artery.layer] && (!isolated || !selectedId || artery.id === selectedId));
}

// Only map vessels with matching territory lessons. Communicating arteries
// and ICA have no dedicated territory lesson in the current content set.
export const arteryTerritoryLessons: Record<string, string> = {
  "MCA-L": "left-mca", "MCA-R": "right-mca",
  "ACA-L": "aca", "ACA-R": "aca",
  "PCA-L": "pca", "PCA-R": "pca",
  "VA-L": "vertebrobasilar", "VA-R": "vertebrobasilar", BA: "vertebrobasilar"
};
