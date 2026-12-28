import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { deepStructures, forSide, occlusionSites } from "@/data/atlas";
import { brainQuestions } from "@/data/brainQuiz";
import { bedsideQuestions, checksIn, checkTimes, monitoring, treatmentQuestions } from "@/data/care";
import { caseStepTotal, strokeCases } from "@/data/cases";
import { lessonIds, lessons } from "@/data/lessons";
import { NIHSS_MAX, nihssItems, nihssQuestions, practicePatient, practiceTotal } from "@/data/nihss";
import { brainParts, explodeOffset, partGroups, peelOf, peelStage, peelSteps, tissueClear, tissueSteps } from "@/data/brainParts";
import { teachingFor } from "@/data/symptoms";
import { focusOfPart, overviewLabels, segmentName, vesselFocuses } from "@/data/vessels";

function names(file: string): string[] {
  const bytes = readFileSync(`public/models/${file}`);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString("utf8")) as { nodes: { name: string }[] };
  return json.nodes.map((node) => node.name);
}

describe("โมเดลกับข้อมูลหลอดเลือด", () => {
  const vessels = names("su-vessels.glb"), tissue = names("su-brain.glb");
  it("ทุกชิ้นที่อ้างถึงมีอยู่จริงในโมเดลทั้งสองข้าง", () => {
    for (const site of occlusionSites) for (const side of ["L", "R"] as const) {
      for (const name of forSide([...site.hidden, ...(site.dimmed ?? []), site.marker], side)) expect(vessels, `${site.id} ${name}`).toContain(name);
      for (const name of forSide(site.deep, side)) expect(tissue, `${site.id} ${name}`).toContain(name);
    }
    for (const label of [...overviewLabels, ...vesselFocuses.flatMap((item) => item.labels)]) expect(vessels, label.text).toContain(label.part);
    for (const part of Object.keys(deepStructures)) expect(tissue.some((name) => name.replace(/_[LR]$/, "") === part), part).toBe(true);
  });
});

describe("ปุ่มเลือกดูหลอดเลือด", () => {
  const vessels = names("su-vessels.glb").filter((name) => name !== "spine");
  it("Circle of Willis เป็นปุ่มแรกและมีเส้นครบวงทั้งสองข้าง", () => {
    const cow = vesselFocuses[0], lit = vessels.filter((name) => cow.match.test(name));
    expect(cow.id).toBe("cow");
    expect(lit.sort()).toEqual(["aca_a1_L", "aca_a1_R", "acom", "basilar_top", "ica_supraclinoid_L", "ica_supraclinoid_R", "pca_p1_L", "pca_p1_R", "pcom_L", "pcom_R"]);
    for (const name of ["A-com", "ACA (A1)", "ICA", "P-com", "PCA (P1)"]) expect(cow.labels.map((label) => label.text)).toContain(name);
  });
  it("ทุกป้ายชี้เส้นที่กำลังเด่น หรือเส้นข้างเคียงที่ใช้อ้างอิง และทุกเส้นมีชื่อ", () => {
    for (const item of vesselFocuses) { expect(vessels.some((name) => item.match.test(name)), item.id).toBe(true); expect(vessels.some((name) => item.frame.test(name)), item.id).toBe(true); expect(item.match.test(item.labels[0].part), item.id).toBe(true); }
    for (const name of vessels) expect(segmentName(name), name).not.toMatch(/_/);
    expect(focusOfPart("acom")).toBe("acom"); expect(focusOfPart("pcom_L")).toBe("pcom"); expect(focusOfPart("mca_m4_sup_fine_R")).toBe("mca"); expect(focusOfPart("pontine_perf_R")).toBe("vb");
    for (const name of vessels) { const id = focusOfPart(name), item = vesselFocuses.find((entry) => entry.id === id); expect(item?.match.test(name), `${name} → ${id}`).toBe(true); }
  });
});

describe("ถอดชิ้นสมอง", () => {
  const tissue = names("su-brain.glb");
  it("ทุกชิ้นในโมเดลมีชื่อ หน้าที่ และอยู่ในรายการให้เลือก", () => {
    const listed = partGroups.flatMap((group) => group.parts);
    for (const mesh of tissue) { const id = mesh.replace(/_[LR]$/, ""); expect(brainParts[id]?.role, mesh).toBeTruthy(); expect(listed, mesh).toContain(id); }
    for (const id of listed) expect(tissue.some((mesh) => mesh.replace(/_[LR]$/, "") === id), id).toBe(true);
  });
  it("แถบเลื่อนแยกกลีบก่อน แล้วถอดสมองใหญ่จนเหลือส่วนลึก", () => {
    const left = (id: string) => tissue.filter((mesh) => peelOf(mesh, peelSteps.find((step) => step.id === id)!.at).gone < 0.98);
    expect(left("whole")).toEqual(tissue); expect(left("apart")).toEqual(tissue);
    expect(tissue.every((mesh) => peelOf(mesh, 0).apart === 0)).toBe(true); expect(peelOf("cortex_frontal_L", 0.5).apart).toBe(1);
    expect(left("deep").some((mesh) => mesh.startsWith("cortex"))).toBe(false); expect(left("deep")).toContain("thalamus_L"); expect(left("deep")).toContain("cerebellum");
    for (const step of peelSteps) expect(peelStage(step.at)).toBe(step.id);
  });
  it("ตอนดูหลอดเลือด ซ่อนเนื้อสมองได้หมด หรือให้เป็นเงาจาง หรือให้เต็ม", () => {
    expect(tissueSteps.map((step) => +tissueClear(step.at).toFixed(2))).toEqual([0, 0.17, 1]);
  });
  it("กลีบซ้ายขวาเลื่อนออกคนละทาง", () => {
    for (const lobe of partGroups[0].parts) expect(explodeOffset(`${lobe}_L`)![0]).toBe(-explodeOffset(`${lobe}_R`)![0]);
    expect(explodeOffset("thalamus_L")).toBeNull();
  });
});

describe("อาการตามข้าง", () => {
  it("สมองซีกซ้ายให้อาการข้างขวาและ aphasia ซีกขวาให้อาการข้างซ้ายและ neglect", () => {
    const left = teachingFor("m1", "L").symptoms.join(" "), right = teachingFor("m1", "R").symptoms.join(" ");
    expect(left).toMatch(/ขาข้างขวาอ่อนแรง/); expect(left).toMatch(/aphasia/); expect(left).toMatch(/มองค้างไปทางซ้าย/); expect(left).not.toMatch(/neglect/);
    expect(right).toMatch(/ขาข้างซ้ายอ่อนแรง/); expect(right).toMatch(/neglect/); expect(right).toMatch(/มองค้างไปทางขวา/); expect(right).not.toMatch(/aphasia/);
  });
  it("สมองน้อยให้ ataxia ข้างเดียวกับรอยโรค", () => {
    for (const id of ["vertebral", "aica", "sca"] as const) expect(teachingFor(id, "R").symptoms.join(" ")).toMatch(/แขนขาข้างขวาทำงานไม่ประสานกัน/);
  });
  it("ทุกจุดมีอาการและสิ่งที่ต้องเฝ้าระวังครบสองข้าง", () => {
    for (const site of occlusionSites) for (const side of ["L", "R"] as const) {
      const teach = teachingFor(site.id, side);
      expect(teach.symptoms.length).toBeGreaterThan(1 - Number(site.group.startsWith("หลอดเลือดเล็ก"))); expect(teach.watch.length).toBeGreaterThan(0);
    }
  });
});

describe("NIHSS", () => {
  it("มี 15 ข้อตามลำดับทางการ และเต็ม 42", () => {
    expect(nihssItems.map((item) => item.code)).toEqual(["1a", "1b", "1c", "2", "3", "4", "5a", "5b", "6a", "6b", "7", "8", "9", "10", "11"]);
    const max = nihssItems.reduce((sum, item) => sum + Math.max(...item.scores.map((score) => Number(score.value) || 0)), 0);
    expect(max).toBe(NIHSS_MAX);
  });
  it("UN ใช้ได้เฉพาะแขน ขา ataxia และพูดไม่ชัด", () => {
    expect(nihssItems.filter((item) => item.scores.some((score) => score.value === "UN")).map((item) => item.code)).toEqual(["5a", "5b", "6a", "6b", "7", "10"]);
  });
  it("ผู้ป่วยฝึกครบทุกข้อ และเฉลยเป็นคะแนนที่มีจริง", () => {
    expect(practicePatient.steps.map((step) => step.code)).toEqual(nihssItems.map((item) => item.code));
    for (const step of practicePatient.steps) expect(nihssItems.find((item) => item.code === step.code)?.scores.map((score) => score.value)).toContain(step.answer);
    expect(practiceTotal).toBe(20);
  });
});

describe("รอบตรวจหลังให้ยา", () => {
  it("ต่อเนื่องครบ 24 ชั่วโมง รวม 36 รอบ", () => {
    expect(monitoring.map(checksIn)).toEqual([8, 12, 16]);
    expect(checkTimes).toHaveLength(36); expect(checkTimes[0]).toBe(15); expect(checkTimes[checkTimes.length - 1]).toBe(1440);
    for (let i = 1; i < monitoring.length; i++) expect(monitoring[i].from).toBe(monitoring[i - 1].to);
  });
});

describe("แบบฝึกและเคส", () => {
  const sets = { brainQuestions, nihssQuestions, treatmentQuestions, bedsideQuestions };
  it("เฉลยอยู่ในตัวเลือก รหัสไม่ซ้ำ และคำตอบไม่ได้อยู่ตำแหน่งเดียวกันหมด", () => {
    for (const [name, list] of Object.entries(sets)) {
      expect(new Set(list.map((q) => q.id)).size, name).toBe(list.length);
      expect(new Set(list.map((q) => q.answer)).size, name).toBeGreaterThan(2);
      for (const q of list) { expect(q.options[q.answer], q.id).toBeTruthy(); expect(new Set(q.options).size, q.id).toBe(q.options.length); expect(q.explain, q.id).toBeTruthy(); }
    }
    for (const item of strokeCases) for (const step of item.steps) expect(step.choices[step.answer]?.result).toMatch(/^ถูกต้อง/);
    expect(caseStepTotal).toBe(10);
  });
  it("มี 5 บทเรียงตามลำดับ", () => { expect(lessons.map((lesson) => lesson.id)).toEqual([...lessonIds]); expect(lessons.map((lesson) => lesson.order)).toEqual([1, 2, 3, 4, 5]); });
});
