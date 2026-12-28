// simplex noise 3 มิติ โดย Ian McEwan และ Stefan Gustavson (webgl-noise, สัญญาอนุญาต MIT)
const NOISE = /* glsl */ `
vec4 permute(vec4 x) { return mod((x * 34.0 + 10.0) * x, 289.0); }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - 0.5;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = vec3(0.285714285714, -0.928571428571, 0.142857142857);
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 x = x_ * ns.x + ns.y, y = floor(j - 7.0 * x_) * ns.x + ns.y;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0, s1 = floor(b1) * 2.0 + 1.0, sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
  vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0 * norm.x, x0), dot(p1 * norm.y, x1), dot(p2 * norm.z, x2), dot(p3 * norm.w, x3)));
}`;

export const quadVertex = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// หนึ่งพิกเซล = หนึ่งอนุภาค แต่ละตัวถูกดึงเข้าหาจุดของรูปทรง แล้วถูกรบกวนด้วย noise เคอร์เซอร์ และคลื่น
export const simulationFragment = /* glsl */ `
precision highp float;
precision highp sampler2D;
layout(location = 0) out vec4 outPosition;
layout(location = 1) out vec4 outVelocity;
uniform sampler2D uPosition, uVelocity, uFrom, uTo;
uniform float uMix, uTime, uDelta, uAttraction, uNoise, uDrift, uPointer, uWaveAge;
uniform bool uSnap;
uniform vec3 uRayOrigin, uRayDirection, uWaveOrigin;
${NOISE}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec3 position = texelFetch(uPosition, cell, 0).xyz;
  vec3 velocity = texelFetch(uVelocity, cell, 0).xyz;
  vec3 from = texelFetch(uFrom, cell, 0).xyz, to = texelFetch(uTo, cell, 0).xyz;

  // อนุภาคออกเดินทางไม่พร้อมกัน รูปทรงจึงค่อย ๆ ก่อตัว
  float seed = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  float travel = smoothstep(seed * 0.45, seed * 0.45 + 0.55, uMix);
  vec3 target = mix(from, to, travel);
  if (uSnap) { outPosition = vec4(target, 0.0); outVelocity = vec4(0.0); return; }

  float transit = 4.0 * travel * (1.0 - travel);
  vec3 p = target * 1.15 + vec3(0.0, 0.0, uTime * 0.3);
  vec3 field = vec3(snoise(p), snoise(p + 31.4), snoise(p + 67.9));
  target += field * (uNoise + uDrift + transit * 0.28);

  vec3 force = (target - position) * uAttraction;

  vec3 toRay = position - uRayOrigin;
  vec3 away = toRay - uRayDirection * dot(toRay, uRayDirection);
  float distance = length(away);
  force += away / max(distance, 0.02) * smoothstep(0.42, 0.0, distance) * 9.0 * uPointer;

  float crest = 0.0;
  if (uWaveAge >= 0.0) {
    vec3 out_ = position - uWaveOrigin;
    float reach = length(out_);
    float ring = (reach - uWaveAge * 1.9) / 0.13;
    crest = exp(-ring * ring) * exp(-uWaveAge * 1.1);
    force += out_ / max(reach, 0.05) * crest * 34.0;
  }

  velocity = (velocity + force * uDelta) * exp(-5.2 * uDelta);
  position += velocity * uDelta;
  outPosition = vec4(position, max(crest, texelFetch(uPosition, cell, 0).w * exp(-3.0 * uDelta)));
  outVelocity = vec4(velocity, 0.0);
}`;

const FETCH = /* glsl */ `
precision highp sampler2D;
uniform sampler2D uPosition, uFrom, uTo;
uniform int uSide;
uniform float uMix, uShift, uShiftY;
ivec2 cellOf(int index) { return ivec2(index % uSide, index / uSide); }
vec4 place(vec3 position, out float depth) {
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  depth = -view.z;
  vec4 clip = projectionMatrix * view;
  clip.xy += vec2(uShift, uShiftY) * clip.w;
  return clip;
}`;

export const pointVertex = /* glsl */ `
${FETCH}
uniform float uSize, uFocus, uCenter;
uniform int uRegion;
out vec4 vColor;
const vec3 INK = vec3(0.063, 0.067, 0.078), BLUE = vec3(0.0, 0.298, 1.0), FAR = vec3(0.66, 0.70, 0.77);
void main() {
  ivec2 cell = cellOf(gl_VertexID);
  vec4 particle = texelFetch(uPosition, cell, 0);
  float depth;
  gl_Position = place(particle.xyz, depth);

  float seed = fract(float(gl_VertexID) * 0.61803398875);
  float near = 1.0 - smoothstep(uCenter - 1.1, uCenter + 1.2, depth);
  vec3 color = mix(FAR, INK, near);
  if (seed > 0.9) color = mix(color, BLUE, 0.85);

  // ส่วนของสมองที่เลือก: ส่วนนั้นเป็นน้ำเงิน ที่เหลือจางลง
  float region = uMix > 0.5 ? texelFetch(uTo, cell, 0).w : texelFetch(uFrom, cell, 0).w;
  float chosen = uRegion > 0 && int(region + 0.5) == uRegion ? 1.0 : 0.0;
  color = mix(color, chosen > 0.5 ? mix(BLUE, FAR, (1.0 - near) * 0.35) : FAR, uFocus);
  color = mix(color, BLUE, clamp(particle.w * 1.6, 0.0, 1.0));

  float grow = 1.0 + particle.w * 1.2 + uFocus * (chosen * 0.35 - (1.0 - chosen) * 0.2);
  gl_PointSize = max(1.0, uSize * (0.65 + 0.8 * seed * seed) * grow / depth);
  vColor = vec4(color, mix(0.5, 0.95, near));
}`;

export const pointFragment = /* glsl */ `
precision highp float;
in vec4 vColor;
out vec4 outColor;
uniform float uOpacity;
void main() {
  float radius = length(gl_PointCoord - 0.5) * 2.0;
  float edge = fwidth(radius);
  float alpha = (1.0 - smoothstep(1.0 - edge * 1.5, 1.0, radius)) * vColor.a * uOpacity;
  if (alpha < 0.01) discard;
  outColor = vec4(vColor.rgb, alpha);
}`;

// เส้นเชื่อมเกิดเมื่อสองจุดอยู่ใกล้กันจริง จึงขาดและต่อใหม่เองตลอดเวลา
export const linkVertex = /* glsl */ `
${FETCH}
uniform float uLink, uLinkBase, uPointer;
uniform vec3 uRayOrigin, uRayDirection;
out vec4 vColor;
void main() {
  vec3 here = texelFetch(uPosition, cellOf(int(position.x)), 0).xyz;
  vec3 other = texelFetch(uPosition, cellOf(int(position.y)), 0).xyz;
  float depth;
  gl_Position = place(here, depth);
  float closeness = 1.0 - smoothstep(uLink * 0.55, uLink, length(here - other));
  vec3 toRay = here - uRayOrigin;
  float reach = length(toRay - uRayDirection * dot(toRay, uRayDirection));
  float pointed = smoothstep(0.75, 0.25, reach) * uPointer;
  vColor = vec4(mix(vec3(0.33, 0.38, 0.47), vec3(0.0, 0.298, 1.0), max(pointed, 0.25)), closeness * (uLinkBase + pointed * 0.6));
}`;

export const linkFragment = /* glsl */ `
precision highp float;
in vec4 vColor;
out vec4 outColor;
uniform float uOpacity;
void main() { outColor = vec4(vColor.rgb, vColor.a * uOpacity); }`;
