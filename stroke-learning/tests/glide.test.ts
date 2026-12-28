import { describe, expect, it } from "vitest";
import { Glide } from "@/lib/glide";

const run = (glide: Glide, from: number, to: number) => { const list: number[] = []; for (let t = from; t <= to; t += 10) { glide.step(t); list.push(glide.value); } return list; };

describe("การเคลื่อนไหวแบบนุ่ม", () => {
  it("ออกตัวช้า เร็วตรงกลาง แล้วหยุดพอดีที่เป้าหมาย", () => {
    const glide = new Glide(0); glide.to(1, 1000);
    const path = run(glide, 5000, 6000), steps = path.slice(1).map((value, i) => value - path[i]);
    expect(steps.every((step) => step >= 0)).toBe(true);
    expect(Math.max(...steps)).toBeCloseTo(steps[50], 3);
    expect(steps[0]).toBeLessThan(0.001); expect(steps.at(-1)).toBeLessThan(0.001);
    expect(glide.value).toBe(1); expect(glide.step(6010)).toBe(false);
  });
  it("เปลี่ยนเป้าหมายกลางทางแล้วความเร็วไม่สะดุด", () => {
    const glide = new Glide(0); glide.to(1, 1000);
    const before = run(glide, 0, 500); glide.to(3, 1000);
    const after = run(glide, 500, 1500);
    expect(after[1] - after[0]).toBeCloseTo(before.at(-1)! - before.at(-2)!, 3);
    expect(after.at(-1)).toBe(3);
  });
});
