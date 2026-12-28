// จุดเป้าหมายของแต่ละรูปทรง: Float32Array แบบ [x, y, z, ส่วน] ต่ออนุภาค
// ลำดับของจุดสุ่มเสมอ แสดงแค่ส่วนแรกของรายการก็ยังเห็นรูปครบ
export const FORMATIONS = ['wordmark', 'brain', 'knot'] as const;
export type Formation = (typeof FORMATIONS)[number];
export const REGIONS = { mca: 1, aca: 2, pca: 3, vb: 4 } as const;

type Random = () => number;
type Point = [number, number, number, number?];

function seeded(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function direction(random: Random): [number, number, number] {
  const z = random() * 2 - 1, angle = random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
  return [r * Math.cos(angle), r * Math.sin(angle), z];
}
const gaussian = (random: Random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(random() * Math.PI * 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// value noise แบบเรียบ พอสำหรับร่องสมอง
function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const layer = (k: number) => mix(
    mix(hash(xi, yi, k), hash(xi + 1, yi, k), u),
    mix(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u), v);
  return mix(layer(zi), layer(zi + 1), w) * 2 - 1;
}

// สมองแบบนามธรรม: สองซีก ร่องสมอง สมองน้อย และก้านสมอง  x = ข้าง, y = บน, z = หน้า
function brain(random: Random): Point {
  for (;;) {
    const part = random();
    if (part < 0.8) {
      const side = random() < 0.5 ? -1 : 1;
      let [x, y, z] = direction(random);
      x = Math.abs(x);
      const warp = noise(x * 2.1 + side * 9, y * 2.1, z * 2.1) * 0.55;
      const fold = Math.abs(noise(x * 4.1 + warp * 2 + side * 5, y * 4.1 - warp, z * 4.1 + warp * 2));
      // ร่องลึกมีจุดน้อย สันสมองมีจุดมาก
      if (fold < 0.055 || random() > 0.35 + fold * 3) continue;
      const relief = 1 - 0.075 * (1 - smooth(0.04, 0.2, fold));
      const temporal = y < 0 && z > -0.55 ? 0.1 * smooth(0.25, 0.85, x) * smooth(0, 0.45, -y) : 0;
      let px = (x * 0.66 + temporal) * relief, py = y * (y < 0 ? 0.5 : 0.7) * relief, pz = z * (0.95 - 0.05 * y) * relief;
      py -= 0.13 * smooth(0.35, 1, z) * (y > 0 ? 0.6 : -0.4);
      if (y < -0.35 && x < 0.35) continue;
      px = Math.max(px, 0) + 0.028;
      // ข้าง = MCA, แนวกลางด้านหน้าและบน = ACA, ท้ายทอยและด้านล่างหลัง = PCA (แบบย่อเพื่อการเรียนรู้)
      const occipital = z < -0.6 || (z < -0.15 && y < -0.42);
      const midline = x < 0.36 && z > -0.55 && y > -0.2;
      return [side * px, py + 0.2, pz, occipital ? REGIONS.pca : midline ? REGIONS.aca : REGIONS.mca];
    }
    if (part < 0.94) {
      const [x, y, z] = direction(random);
      const folia = Math.abs(Math.sin((y + z * 0.25) * 21));
      if (folia < 0.3 || (Math.abs(x) < 0.08 && random() < 0.6)) continue;
      return [x * 0.46, y * 0.22 - 0.36, z * 0.29 - 0.6, REGIONS.vb];
    }
    const t = random(), angle = random() * Math.PI * 2, radius = mix(0.16, 0.075, t) * (1 + 0.35 * Math.exp(-Math.pow((t - 0.28) / 0.13, 2)));
    return [Math.cos(angle) * radius, mix(-0.16, -0.98, t), Math.sin(angle) * radius - mix(0.14, 0.34, t), REGIONS.vb];
  }
}

function knot(random: Random): Point {
  const t = random() * Math.PI * 2, angle = random() * Math.PI * 2;
  const curve = (s: number) => { const r = 0.78 + 0.3 * Math.cos(3 * s); return [r * Math.cos(2 * s), r * Math.sin(2 * s), 0.42 * Math.sin(3 * s)]; };
  const at = curve(t), ahead = curve(t + 0.01);
  const tangent = at.map((v, k) => ahead[k] - v), length = Math.hypot(...tangent);
  const [a, b, c] = tangent.map((v) => v / length);
  const flat = Math.hypot(a, b) || 1, u = [-b / flat, a / flat, 0], v = [-c * u[1], c * u[0], a * u[1] - b * u[0]];
  // เส้นใยเรียงตามผิวท่อ แทนการกระจายสุ่ม
  const strand = Math.round(angle / (Math.PI * 2) * 22) / 22 * Math.PI * 2 + t * 3, radius = 0.17 + gaussian(random) * 0.004;
  return at.map((value, k) => value + (u[k] * Math.cos(strand) + v[k] * Math.sin(strand)) * radius) as Point;
}

function wordmark(random: Random, narrow: boolean): () => Point {
  const canvas = document.createElement('canvas');
  const lines = ['STROKE', 'UNIT'], fontSize = 200, width = 860, height = lines.length * 200 + 40;
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.font = `700 ${fontSize}px "IBM Plex Sans Thai", "Leelawadee UI", sans-serif`;
  context.textBaseline = 'alphabetic';
  lines.forEach((line, i) => context.fillText(line, (width - context.measureText(line).width) / 2, 180 + i * 200));
  const { data } = context.getImageData(0, 0, width, height);
  const filled: number[] = [];
  for (let i = 3; i < data.length; i += 4) if (data[i] > 128) filled.push((i - 3) / 4);
  const scale = (narrow ? 2.1 : 2.75) / width;
  return () => {
    const pixel = filled[Math.floor(random() * filled.length)];
    return [((pixel % width) + random() - width / 2) * scale, (height / 2 - Math.floor(pixel / width) - random()) * scale, gaussian(random) * 0.02];
  };
}

export function createFormation(name: Formation, count: number, narrow: boolean): Float32Array {
  const random = seeded(FORMATIONS.indexOf(name) + 11);
  const next: () => Point = {
    wordmark: () => wordmark(random, narrow), brain: () => () => brain(random),
    knot: () => () => knot(random)
  }[name]();
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const point = next();
    data[i * 4] = point[0]; data[i * 4 + 1] = point[1]; data[i * 4 + 2] = point[2]; data[i * 4 + 3] = point[3] ?? 0;
  }
  return data;
}

// คู่ของจุดที่อยู่ใกล้กันในรูปทรงหนึ่ง คำนวณครั้งเดียวต่อรูป แล้วให้ GPU ตัดสินว่าจะวาดเส้นหรือไม่
export function createLinks(points: Float32Array, nodes: number, neighbours: number): Float32Array {
  const pairs: number[] = [];
  const nearest = new Int32Array(neighbours), distances = new Float32Array(neighbours);
  for (let i = 0; i < nodes; i++) {
    distances.fill(Infinity);
    for (let j = 0; j < nodes; j++) {
      if (i === j) continue;
      const dx = points[i * 4] - points[j * 4], dy = points[i * 4 + 1] - points[j * 4 + 1], dz = points[i * 4 + 2] - points[j * 4 + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d >= distances[neighbours - 1]) continue;
      let slot = neighbours - 1;
      while (slot > 0 && distances[slot - 1] > d) { distances[slot] = distances[slot - 1]; nearest[slot] = nearest[slot - 1]; slot--; }
      distances[slot] = d; nearest[slot] = j;
    }
    for (const j of nearest) pairs.push(i, j, 0, j, i, 0);
  }
  return new Float32Array(pairs);
}
