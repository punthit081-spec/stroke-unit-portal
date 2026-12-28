// จุดอุดตันที่ใช้สอน: ส่วนของหลอดเลือดที่มองไม่เห็นใน CTA, เขตสมองที่ขาดเลือด และโครงสร้างลึกที่เกี่ยวข้อง
// ชื่อส่วนตรงกับชื่อชิ้นใน public/models/su-vessels.glb และ su-brain.glb ("*" แทนข้าง L หรือ R)
export type Side = "L" | "R";
export type SiteId =
  | "ica-neck" | "ica-t" | "m1" | "m2-sup" | "m2-inf" | "aca" | "pca" | "basilar"
  | "vertebral" | "aica" | "sca" | "lsa" | "pontine" | "thalamic";

export interface OcclusionSite {
  id: SiteId;
  /** ชื่อย่อที่ใช้บนปุ่ม */
  short: string;
  group: "ระบบหน้า (anterior circulation)" | "ระบบหลัง (posterior circulation)" | "หลอดเลือดเล็ก (small vessel)";
  /** กึ่งกลาง ไม่มีซ้ายขวา */
  midline?: boolean;
  /** เล็กกว่าที่ CTA มองเห็น */
  invisibleOnCta?: boolean;
  hidden: string[];
  dimmed?: string[];
  /** น้ำหนักระบายสีสมองใหญ่ [ACA, MCA แขนงบน, MCA แขนงล่าง, PCA] */
  cortex?: [number, number, number, number];
  bothCortex?: boolean;
  /** สมองน้อย [SCA, AICA, PICA] */
  cerebellum?: [number, number, number];
  deep: string[];
  /** ส่วนที่ใช้ชี้จุดตัน */
  marker: string;
}

const M2 = ["mca_m2_sup_*", "mca_m4_sup_*", "mca_m2_inf_*", "mca_m4_inf_*"];

export const occlusionSites: OcclusionSite[] = [
  { id: "ica-neck", short: "ICA ที่คอ", group: "ระบบหน้า (anterior circulation)", marker: "ica_bulb_*",
    hidden: ["ica_cervical_*", "ica_petrous_*", "ica_cavernous_*", "ophthalmic_*"], dimmed: ["ica_supraclinoid_*", "aca_a1_*", "mca_m1_*", "mca_m1_distal_*", ...M2],
    cortex: [0.35, 1, 1, 0], deep: ["putamen_*", "globus_pallidus_*", "caudate_*", "internal_capsule_*"] },
  { id: "ica-t", short: "ICA terminus", group: "ระบบหน้า (anterior circulation)", marker: "ica_supraclinoid_*",
    hidden: ["ica_supraclinoid_*", "aca_a1_*", "mca_m1_*", "mca_m1_distal_*", "lsa_*", "acha_*", ...M2], dimmed: ["aca_a2_*", "aca_a3_*", "aca_a4_*"],
    cortex: [0.35, 1, 1, 0], deep: ["putamen_*", "globus_pallidus_*", "caudate_*", "internal_capsule_*"] },
  { id: "m1", short: "MCA (M1)", group: "ระบบหน้า (anterior circulation)", marker: "mca_m1_distal_*",
    hidden: ["mca_m1_distal_*", "lsa_*", ...M2], cortex: [0, 1, 1, 0], deep: ["putamen_*", "globus_pallidus_*", "caudate_*", "internal_capsule_*"] },
  { id: "m2-sup", short: "MCA แขนงบน (M2)", group: "ระบบหน้า (anterior circulation)", marker: "mca_m2_sup_*",
    hidden: ["mca_m2_sup_*", "mca_m4_sup_*"], cortex: [0, 1, 0, 0], deep: [] },
  { id: "m2-inf", short: "MCA แขนงล่าง (M2)", group: "ระบบหน้า (anterior circulation)", marker: "mca_m2_inf_*",
    hidden: ["mca_m2_inf_*", "mca_m4_inf_*"], cortex: [0, 0, 1, 0], deep: [] },
  { id: "aca", short: "ACA (A2)", group: "ระบบหน้า (anterior circulation)", marker: "aca_a2_*",
    hidden: ["aca_a2_*", "aca_a3_*", "aca_a4_*"], cortex: [1, 0, 0, 0], deep: [] },
  { id: "pca", short: "PCA", group: "ระบบหลัง (posterior circulation)", marker: "pca_p2_*",
    hidden: ["pca_p2_*", "pca_p3_*", "pca_p4_*"], cortex: [0, 0, 0, 1], deep: ["thalamus_*", "hippocampus_*"] },
  { id: "basilar", short: "Basilar", group: "ระบบหลัง (posterior circulation)", midline: true, marker: "basilar_top",
    hidden: ["basilar_top", "sca_L", "sca_R", "pontine_perf_L", "pontine_perf_R", "thalamoperf_L", "thalamoperf_R"],
    dimmed: ["pca_p1_L", "pca_p1_R", "pca_p2_L", "pca_p2_R", "pca_p3_L", "pca_p3_R", "pca_p4_L", "pca_p4_R"],
    cortex: [0, 0, 0, 0.6], bothCortex: true, cerebellum: [1, 0, 0], deep: ["pons", "midbrain", "thalamus_L", "thalamus_R"] },
  { id: "vertebral", short: "Vertebral / PICA", group: "ระบบหลัง (posterior circulation)", marker: "va_v4_*",
    hidden: ["va_v4_*", "pica_*"], cerebellum: [0, 0, 1], deep: ["medulla"] },
  { id: "aica", short: "AICA", group: "ระบบหลัง (posterior circulation)", marker: "aica_*", hidden: ["aica_*"], cerebellum: [0, 1, 0], deep: ["pons"] },
  { id: "sca", short: "SCA", group: "ระบบหลัง (posterior circulation)", marker: "sca_*", hidden: ["sca_*"], cerebellum: [1, 0, 0], deep: [] },
  { id: "lsa", short: "Lenticulostriate", group: "หลอดเลือดเล็ก (small vessel)", invisibleOnCta: true, marker: "lsa_*", hidden: ["lsa_*"], deep: ["internal_capsule_*", "putamen_*"] },
  { id: "thalamic", short: "Thalamoperforator", group: "หลอดเลือดเล็ก (small vessel)", invisibleOnCta: true, marker: "thalamoperf_*", hidden: ["thalamoperf_*"], deep: ["thalamus_*"] },
  { id: "pontine", short: "Pontine perforator", group: "หลอดเลือดเล็ก (small vessel)", invisibleOnCta: true, marker: "pontine_perf_*", hidden: ["pontine_perf_*"], deep: ["pons"] }
];

export const siteById = (id: SiteId): OcclusionSite => occlusionSites.find((site) => site.id === id) as OcclusionSite;
export const forSide = (names: string[], side: Side): string[] => names.map((name) => name.replace("*", side));

/** ชื่อโครงสร้างลึก ภาษาไทยกำกับศัพท์อังกฤษ */
export const deepStructures: Record<string, { color: string; name: string; role: string }> = {
  thalamus: { color: "#8b6fd6", name: "Thalamus", role: "สถานีส่งต่อความรู้สึกจากร่างกายไปผิวสมอง และช่วยให้ตื่นตัว" },
  caudate: { color: "#3f8fd2", name: "Caudate nucleus", role: "ช่วยวางแผนและควบคุมการเคลื่อนไหว" },
  putamen: { color: "#2fa58a", name: "Putamen", role: "ช่วยควบคุมการเคลื่อนไหว เป็นจุดที่พบเลือดออกจากความดันสูงได้บ่อย" },
  globus_pallidus: { color: "#7dbb42", name: "Globus pallidus", role: "ปรับแรงและจังหวะของการเคลื่อนไหว" },
  internal_capsule: { color: "#f0a83a", name: "Internal capsule", role: "ทางรวมเส้นใยสั่งการแขนขา รอยโรคเล็กที่นี่ทำให้อ่อนแรงทั้งซีกได้" },
  hippocampus: { color: "#d9669b", name: "Hippocampus", role: "สร้างความจำใหม่" },
  amygdala: { color: "#c98a6b", name: "Amygdala", role: "เกี่ยวกับอารมณ์และความกลัว" },
  corpus_callosum: { color: "#e9e2d0", name: "Corpus callosum", role: "สะพานเส้นใยเชื่อมสมองสองซีก" },
  ventricles: { color: "#5aa9d6", name: "Ventricles", role: "โพรงน้ำไขสันหลัง ถ้าสมองน้อยบวมกดทาง น้ำจะคั่ง (hydrocephalus)" },
  midbrain: { color: "#d7b48c", name: "Midbrain", role: "คุมการกลอกตาและรูม่านตา" },
  pons: { color: "#cfa27a", name: "Pons", role: "ทางผ่านของเส้นใยสั่งการ และคุมใบหน้ากับการกลอกตาไปด้านข้าง" },
  medulla: { color: "#c2916b", name: "Medulla", role: "คุมการหายใจ การเต้นของหัวใจ และการกลืน" }
};
export const baseName = (part: string) => part.replace(/_[LR]$/, "");
