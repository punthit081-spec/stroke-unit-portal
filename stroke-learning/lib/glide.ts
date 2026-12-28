/**
 * ค่าที่เคลื่อนจากจุดหนึ่งไปอีกจุดหนึ่งแบบออกตัวช้า เร็วตรงกลาง แล้วผ่อนลงจนหยุด
 * เปลี่ยนเป้าหมายกลางทางได้ โดยความเร็วต่อเนื่องไม่สะดุด
 */
export class Glide {
  value: number;
  goal: number;
  private from = 0;
  private push = 0;
  private span = 0;
  private start: number | null = null;
  private live = false;
  private speed = 0;

  constructor(value: number) { this.value = value; this.goal = value; }

  /** ตั้งเป้าหมายใหม่ span เป็นมิลลิวินาที เริ่มนับเมื่อเรียก step ครั้งแรก การโหลดที่ช้าจึงไม่กินเวลาเคลื่อนไหว */
  to(goal: number, span: number) {
    if (goal === this.goal) return;
    this.goal = goal;
    if (span <= 0) { this.set(goal); return; }
    this.from = this.value; this.push = this.live ? this.speed * span : 0; this.span = span; this.start = null; this.live = true;
  }
  set(value: number) { this.value = value; this.goal = value; this.live = false; this.speed = 0; }
  stop() { this.set(this.value); }

  /** คืนค่า true ถ้ายังเคลื่อนอยู่ */
  step(now: number): boolean {
    if (!this.live) return false;
    this.start ??= now;
    const t = (now - this.start) / this.span;
    if (t >= 1) { this.set(this.goal); return false; }
    // เส้นโค้งกำลังห้า: ตำแหน่ง ความเร็ว และความเร่งต่อเนื่องทั้งสองปลาย
    const d = this.goal - this.from, v = this.push, a = 10 * d - 6 * v, b = -15 * d + 8 * v, c = 6 * d - 3 * v;
    this.value = this.from + v * t + a * t ** 3 + b * t ** 4 + c * t ** 5;
    this.speed = (v + 3 * a * t ** 2 + 4 * b * t ** 3 + 5 * c * t ** 4) / this.span;
    return true;
  }
}
