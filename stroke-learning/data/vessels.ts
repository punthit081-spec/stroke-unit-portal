import type { ViewId } from "@/components/atlas/BrainStage";

/** สีประจำกลุ่มหลอดเลือด: dark ใช้บนพื้นดำของ CTA, light ใช้บนเนื้อสมอง ผ่านการตรวจว่าคนตาบอดสีแยกคู่ที่อยู่ติดกันได้ */
export const families = {
  carotid: { dark: "#cf8a00", light: "#a86d00", name: "ICA / CCA" }, aca: { dark: "#2f8fff", light: "#1f6fe0", name: "ACA" }, mca: { dark: "#f0443a", light: "#c8261d", name: "MCA" },
  pca: { dark: "#a56bff", light: "#7a3fd6", name: "PCA" }, basilar: { dark: "#18a558", light: "#0d7a3e", name: "Vertebral / Basilar" }, cerebellar: { dark: "#dd4f9f", light: "#b92f7f", name: "SCA / AICA / PICA" },
  link: { dark: "#f4f6fa", light: "#33383f", name: "A-com / P-com" }, other: { dark: "#8b94a3", light: "#7c8492", name: "เส้นอื่น" }
} as const;
export type Family = keyof typeof families;
const FAMILY: [RegExp, Family][] = [
  [/^(cca|ica|ophthalmic|acha)/, "carotid"], [/^aca/, "aca"], [/^(mca|lsa)/, "mca"], [/^(pca|thalamoperf)/, "pca"], [/^(va_|basilar|pontine)/, "basilar"], [/^(sca|aica|pica)/, "cerebellar"], [/^(acom|pcom)/, "link"]
];
export const familyOf = (part: string): Family => FAMILY.find(([pattern]) => pattern.test(part))?.[1] ?? "other";

export type FocusId = "cow" | "mca" | "aca" | "pca" | "acom" | "pcom" | "ica" | "vb" | "cerebellar" | "neck";
export interface VesselFocus {
  id: FocusId; button: string; title: string; about: string; find: string;
  /** ชิ้นที่ทำให้เด่น */
  match: RegExp;
  /** ชิ้นที่ใช้จัดกรอบภาพ */
  frame: RegExp;
  view: ViewId; region: "head" | "full";
  labels: { part: string; text: string }[];
}
export const vesselFocuses: VesselFocus[] = [
  { id: "cow", button: "Circle of Willis", title: "Circle of Willis", match: /^(acom|aca_a1|ica_supraclinoid|pcom|pca_p1|basilar_top)/, frame: /^(acom|aca_a1|ica_supraclinoid|pcom|pca_p1)/, view: "base", region: "head",
    about: "วงหลอดเลือดที่ฐานสมอง เชื่อมระบบหน้ากับระบบหลัง และซ้ายกับขวา ถ้าเส้นหนึ่งตัน เลือดอาจอ้อมมาช่วยทางวงนี้ได้",
    find: "มองจากฐานสมอง ด้านหน้าอยู่บน ไล่จาก A-com ตรงกลางบน ไป A1, ICA, P-com, P1 แล้วจบที่ปลาย Basilar",
    labels: [{ part: "acom", text: "A-com" }, { part: "aca_a1_L", text: "ACA (A1)" }, { part: "ica_supraclinoid_L", text: "ICA" }, { part: "pcom_L", text: "P-com" }, { part: "pca_p1_L", text: "PCA (P1)" },
      { part: "aca_a1_R", text: "ACA (A1)" }, { part: "ica_supraclinoid_R", text: "ICA" }, { part: "pcom_R", text: "P-com" }, { part: "pca_p1_R", text: "PCA (P1)" }, { part: "basilar_top", text: "Basilar" }] },
  { id: "mca", button: "MCA", title: "Middle cerebral artery (MCA)", match: /^(mca|lsa)/, frame: /^mca/, view: "front", region: "head",
    about: "เส้นใหญ่ที่สุดที่ออกจาก ICA เลี้ยงด้านข้างของสมอง ซึ่งคุมหน้า แขน และภาษา เป็นเส้นที่ตันบ่อย",
    find: "จากหน้าตรง M1 วิ่งออกข้างเกือบเป็นแนวนอน แล้วแตกเป็น M2 ก่อนกระจายเป็น M4 บนผิวสมอง",
    labels: [{ part: "mca_m1_L", text: "M1" }, { part: "mca_m2_sup_L", text: "M2 บน" }, { part: "mca_m2_inf_L", text: "M2 ล่าง" }, { part: "mca_m4_sup_L", text: "M4" }, { part: "mca_m1_R", text: "M1" }, { part: "mca_m2_sup_R", text: "M2" }, { part: "mca_m4_inf_R", text: "M4" }] },
  { id: "aca", button: "ACA", title: "Anterior cerebral artery (ACA)", match: /^(aca|acom)/, frame: /^aca/, view: "left", region: "head",
    about: "เลี้ยงด้านในของสมองซึ่งคุมขา และส่วนหน้าที่เกี่ยวกับความริเริ่ม",
    find: "จากด้านข้าง A2 ขึ้นไปข้างหน้าแล้วโค้งไปหลังตามขอบ corpus callosum",
    labels: [{ part: "aca_a1_L", text: "A1" }, { part: "aca_a2_L", text: "A2" }, { part: "aca_a3_L", text: "A3" }, { part: "aca_a4_L", text: "A4" }] },
  { id: "pca", button: "PCA", title: "Posterior cerebral artery (PCA)", match: /^(pca|basilar_top|thalamoperf)/, frame: /^pca/, view: "base", region: "head",
    about: "เลี้ยงสมองส่วนหลังที่ใช้มองเห็น และ thalamus",
    find: "จากฐานสมอง ปลาย Basilar แยกเป็นสองเส้น อ้อม midbrain ไปด้านหลัง",
    labels: [{ part: "pca_p1_L", text: "P1" }, { part: "pca_p2_L", text: "P2" }, { part: "pca_p4_L", text: "P4" }, { part: "pca_p1_R", text: "P1" }, { part: "pca_p2_R", text: "P2" }, { part: "pca_p4_R", text: "P4" }, { part: "basilar_top", text: "Basilar" }] },
  { id: "acom", button: "A-com", title: "Anterior communicating artery (A-com)", match: /^acom/, frame: /^(acom|aca_a1)/, view: "base", region: "head",
    about: "เส้นสั้นๆ ที่เชื่อม ACA ซ้ายกับขวา เป็นตำแหน่งที่พบเส้นเลือดโป่งพอง (aneurysm) ได้บ่อย",
    find: "อยู่ตรงกลางด้านหน้าของ Circle of Willis ระหว่างปลาย A1 สองข้าง",
    labels: [{ part: "acom", text: "A-com" }, { part: "aca_a1_L", text: "ACA (A1) ซ้าย" }, { part: "aca_a1_R", text: "ACA (A1) ขวา" }] },
  { id: "pcom", button: "P-com", title: "Posterior communicating artery (P-com)", match: /^pcom/, frame: /^(pcom|ica_supraclinoid|pca_p1)/, view: "base", region: "head",
    about: "เชื่อม ICA กับ PCA คือเชื่อมระบบหน้ากับระบบหลัง บางคนเล็กมากหรือไม่มีข้างหนึ่ง",
    find: "อยู่ด้านข้างของ Circle of Willis วิ่งจาก ICA ไปด้านหลังหา PCA",
    labels: [{ part: "pcom_L", text: "P-com ซ้าย" }, { part: "pcom_R", text: "P-com ขวา" }, { part: "ica_supraclinoid_L", text: "ICA" }, { part: "pca_p1_R", text: "PCA (P1)" }] },
  { id: "ica", button: "ICA", title: "Internal carotid artery (ICA)", match: /^(ica|ophthalmic|acha)/, frame: /^ica_(petrous|cavernous|supraclinoid)/, view: "oblique", region: "head",
    about: "นำเลือดจากคอเข้าสมองระบบหน้า แล้วแยกเป็น ACA กับ MCA ที่ ICA terminus",
    find: "มองหาส่วนที่คดเป็นรูปตัว S ข้างกระดูกฐานกะโหลก เรียกว่า carotid siphon",
    labels: [{ part: "ica_petrous_L", text: "ส่วนในกระดูก (petrous)" }, { part: "ica_cavernous_L", text: "Carotid siphon" }, { part: "ica_supraclinoid_L", text: "ICA terminus" }] },
  { id: "vb", button: "Vertebral / Basilar", title: "Vertebral และ Basilar artery", match: /^(va_|basilar|pontine)/, frame: /^(va_v4|basilar)/, view: "front", region: "head",
    about: "Vertebral สองเส้นรวมกันเป็น Basilar หน้าก้านสมอง เลี้ยงก้านสมองและสมองน้อย",
    find: "จากหน้าตรง เห็นเป็นตัว Y กลับหัวที่กึ่งกลาง สองเส้นล่างคือ V4 เส้นเดียวด้านบนคือ Basilar",
    labels: [{ part: "va_v4_L", text: "V4 ซ้าย" }, { part: "va_v4_R", text: "V4 ขวา" }, { part: "basilar", text: "Basilar" }, { part: "basilar_top", text: "Basilar tip" }] },
  { id: "cerebellar", button: "SCA / AICA / PICA", title: "หลอดเลือดเลี้ยงสมองน้อย", match: /^(sca|aica|pica)/, frame: /^(sca|aica|pica)/, view: "back", region: "head",
    about: "SCA เลี้ยงส่วนบน AICA เลี้ยงส่วนหน้าข้าง และ PICA เลี้ยงส่วนล่างของสมองน้อย",
    find: "จากด้านหลัง SCA อยู่บนสุด PICA อยู่ล่างสุด",
    labels: [{ part: "sca_L", text: "SCA" }, { part: "aica_L", text: "AICA" }, { part: "pica_L", text: "PICA" }, { part: "sca_R", text: "SCA" }, { part: "aica_R", text: "AICA" }, { part: "pica_R", text: "PICA" }] },
  { id: "neck", button: "หลอดเลือดที่คอ", title: "หลอดเลือดที่คอ", match: /^(arch|brachio|subclav|cca|ica_bulb|ica_cervical|eca|va_v[123])/, frame: /^(arch|subclav|cca|ica_bulb|ica_cervical|va_v[123])/, view: "front", region: "full",
    about: "CCA แยกเป็น ICA ที่ไปเลี้ยงสมอง กับ ECA ที่ไปเลี้ยงใบหน้า ส่วน Vertebral ลอดผ่านรูในกระดูกคอ",
    find: "ICA ที่คอไม่มีแขนง ส่วน ECA มีแขนงออกไปใบหน้า ใช้แยกสองเส้นนี้ออกจากกัน",
    labels: [{ part: "arch", text: "Aortic arch" }, { part: "brachiocephalic", text: "Brachiocephalic" }, { part: "subclavian_L", text: "Subclavian" }, { part: "cca_L", text: "CCA" }, { part: "ica_bulb_L", text: "Carotid bulb" }, { part: "ica_cervical_L", text: "ICA" }, { part: "eca_L", text: "ECA" },
      { part: "va_v1_R", text: "Vertebral V1" }, { part: "va_v2_R", text: "V2" }, { part: "va_v3_R", text: "V3" }] }
];
export const focusById = (id: FocusId): VesselFocus => vesselFocuses.find((item) => item.id === id) as VesselFocus;

/** ป้ายตอนดูทั้งภาพ มีเท่าที่จำเป็น */
export const overviewLabels = [{ part: "mca_m1_L", text: "MCA" }, { part: "aca_a2_L", text: "ACA" }, { part: "ica_cavernous_L", text: "ICA" }, { part: "pcom_L", text: "P-com" }, { part: "acom", text: "A-com" }, { part: "pca_p2_R", text: "PCA" }, { part: "basilar", text: "Basilar" }, { part: "va_v4_R", text: "Vertebral" }];

const SEGMENTS: [RegExp, string][] = [
  [/^arch/, "Aortic arch"], [/^brachio/, "Brachiocephalic"], [/^subclav/, "Subclavian"], [/^cca/, "Common carotid (CCA)"], [/^ica_bulb/, "Carotid bulb"], [/^ica_cervical/, "ICA ส่วนคอ"], [/^ica_petrous/, "ICA ส่วนในกระดูก"], [/^ica_cavernous/, "Carotid siphon"], [/^ica_supra/, "ICA terminus"],
  [/^eca/, "External carotid (ECA)"], [/^ophthalmic/, "Ophthalmic"], [/^acha/, "Anterior choroidal"], [/^va_v1/, "Vertebral V1"], [/^va_v2/, "Vertebral V2"], [/^va_v3/, "Vertebral V3"], [/^va_v4/, "Vertebral V4"], [/^basilar/, "Basilar"],
  [/^pica/, "PICA"], [/^aica/, "AICA"], [/^sca/, "SCA"], [/^pca_p1/, "PCA (P1)"], [/^pca_p2/, "PCA (P2)"], [/^pca/, "PCA แขนงปลาย"], [/^pcom/, "P-com"], [/^acom/, "A-com"], [/^aca_a1/, "ACA (A1)"], [/^aca_a2/, "ACA (A2)"], [/^aca/, "ACA แขนงปลาย"],
  [/^mca_m1/, "MCA (M1)"], [/^mca_m2/, "MCA (M2)"], [/^mca/, "MCA แขนงปลาย (M4)"], [/^lsa/, "Lenticulostriate"], [/^thalamoperf/, "Thalamoperforator"], [/^pontine/, "Pontine perforator"]
];
export function segmentName(part: string): string {
  const name = SEGMENTS.find(([pattern]) => pattern.test(part))?.[1] ?? part;
  return /_L$/.test(part) ? `${name} ซ้าย` : /_R$/.test(part) ? `${name} ขวา` : name;
}
/** แตะเส้นไหนก็ต้องได้กลุ่มของเส้นนั้น */
export function focusOfPart(part: string): FocusId {
  if (part.startsWith("acom")) return "acom";
  if (part.startsWith("pcom")) return "pcom";
  if (/^(ica_bulb|ica_cervical|cca|va_v[123])/.test(part)) return "neck";
  return ({ carotid: "ica", aca: "aca", mca: "mca", pca: "pca", basilar: "vb", cerebellar: "cerebellar", link: "cow", other: "neck" } as const)[familyOf(part)];
}

/** ป้ายส่วนของสมอง at = ตำแหน่ง (ซ้าย+, บน+, หน้า+ หน่วยซม.) facing = ทิศที่มองเห็น */
export const brainLabels: { text: string; at: [number, number, number]; facing: [number, number, number]; only?: "inside" | "outside"; leftOnly?: boolean }[] = [
  { text: "Frontal lobe", at: [4.3, 3.2, 3.8], facing: [0.9, 0.3, 0.3], only: "outside" }, { text: "Motor: แขนและหน้า", at: [5.2, 3.4, -0.4], facing: [1, 0.2, 0], only: "outside" }, { text: "Sensory", at: [5.5, 3.3, -1.9], facing: [1, 0.2, 0], only: "outside" },
  { text: "Broca: การพูด", at: [5.3, 1.0, 2.0], facing: [1, 0, 0.2], only: "outside", leftOnly: true }, { text: "Wernicke: ความเข้าใจ", at: [6.3, 1.2, -4.3], facing: [1, 0, -0.1], only: "outside", leftOnly: true },
  { text: "Temporal lobe", at: [6.4, -1.5, -1.6], facing: [1, -0.1, 0], only: "outside" }, { text: "Parietal lobe", at: [4.0, 4.8, -5.8], facing: [0.8, 0.5, -0.2], only: "outside" }, { text: "Occipital lobe", at: [3.0, 1.2, -9.4], facing: [0.5, 0, -0.8], only: "outside" },
  { text: "Cerebellum", at: [3.6, -3.6, -7.2], facing: [0.6, -0.2, -0.7] },
  { text: "Motor: ขา", at: [0.3, 5.6, -2.6], facing: [-1, 0, 0], only: "inside" }, { text: "Visual cortex", at: [0.3, 0.7, -8.4], facing: [-1, 0, 0], only: "inside" }, { text: "Corpus callosum", at: [0, 2.6, -1.4], facing: [-1, 0, 0], only: "inside" }, { text: "Pons", at: [0, -2.8, -1.8], facing: [-1, 0, 0], only: "inside" }, { text: "Medulla", at: [0, -5.2, -2.6], facing: [-1, 0, 0], only: "inside" }
];
