import * as THREE from "three";

export interface PaintUniforms {
  paint: { value: THREE.Vector4 };
  paintColor: { value: THREE.Color };
}

const NOISE = `float suHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float suNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(suHash(i), suHash(i + vec3(1,0,0)), f.x), mix(suHash(i + vec3(0,1,0)), suHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(suHash(i + vec3(0,0,1)), suHash(i + vec3(1,0,1)), f.x), mix(suHash(i + vec3(0,1,1)), suHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/** ให้ค่าความทึบมีผลเสมอ จึงจางเข้าออกได้โดยไม่ต้องคอมไพล์วัสดุใหม่กลางการเคลื่อนไหว */
const FADE = "gl_FragColor = vec4(outgoingLight, diffuseColor.a);";
export function fadable<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", FADE); };
  material.customProgramCacheKey = () => "su-fade";
  return material;
}

/**
 * ผิวสมอง: สีเนื้อ เงาในร่องมาจากการปั้น เพิ่มลายละเอียดและระบายเขตเลี้ยงด้วยน้ำหนัก 4 ช่องใน _region
 */
export function cortexMaterial(color: string): { material: THREE.MeshPhysicalMaterial; uniforms: PaintUniforms } {
  const uniforms: PaintUniforms = {
    paint: { value: new THREE.Vector4(0, 0, 0, 0) },
    paintColor: { value: new THREE.Color("#e5484d") }
  };
  const material = new THREE.MeshPhysicalMaterial({
    color, vertexColors: true, roughness: 0.68, envMapIntensity: 0.42
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 _region; attribute vec4 _inner; varying vec4 vRegion; varying float vInner; varying float vMottle;\n" + NOISE)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRegion = _region / 255.0; vInner = _inner.x / 25.0; vec3 spot = (modelMatrix * vec4(position, 1.0)).xyz; vMottle = suNoise(spot * 5.0) * 0.6 + suNoise(spot * 13.0) * 0.4;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec4 vRegion; varying float vInner; varying float vMottle; uniform vec4 paint; uniform vec3 paintColor;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float mottle = vMottle;
diffuseColor.rgb *= 0.96 + 0.08 * mottle;
// หน้าตัด: เนื้อเทาเป็นแถบตามผิว ข้างในเป็นเนื้อขาว
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.085, 0.075), smoothstep(0.7, 1.2, vInner));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.31, 0.21) * (0.95 + 0.07 * mottle), smoothstep(3.0, 3.4, vInner));
float on = dot(paint, smoothstep(vec4(0.42), vec4(0.56), vRegion));
float shadeKeep = dot(diffuseColor.rgb, vec3(0.45, 0.35, 0.2)) * 1.55;
diffuseColor.rgb = mix(diffuseColor.rgb, paintColor * (0.25 + shadeKeep), clamp(on, 0.0, 1.0) * 0.82);`)
      .replace("#include <opaque_fragment>", FADE);
  };
  material.customProgramCacheKey = () => "su-cortex-4";
  return { material, uniforms };
}

/** ภาพแบบ MIP ของ CTA: หลอดเลือดสว่างตามความหนาที่รังสีผ่าน และเก็บค่าสว่างสุดในแต่ละจุด */
export function mipMaterial(density: number, color = "#ffffff"): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { density: { value: density }, tint: { value: new THREE.Color(color) }, dim: { value: 1 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; uniform float density; uniform float dim; uniform vec3 tint; void main() { float thick = pow(abs(dot(normalize(vN), normalize(vV))), 0.7); gl_FragColor = vec4(tint * density * dim * (0.22 + 0.78 * thick), 1.0); }",
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    depthTest: false, depthWrite: false, transparent: true
  });
}
