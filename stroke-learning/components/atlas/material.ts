import * as THREE from "three";

export interface PaintUniforms {
  paint: { value: THREE.Vector4 };
  paintColor: { value: THREE.Color };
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
    color, vertexColors: true, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.38, envMapIntensity: 0.38
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 _region; varying vec4 vRegion; varying vec3 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRegion = _region / 255.0; vSpot = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec4 vRegion; varying vec3 vSpot; uniform vec4 paint; uniform vec3 paintColor;
float suHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float suNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(suHash(i), suHash(i + vec3(1,0,0)), f.x), mix(suHash(i + vec3(0,1,0)), suHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(suHash(i + vec3(0,0,1)), suHash(i + vec3(1,0,1)), f.x), mix(suHash(i + vec3(0,1,1)), suHash(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float mottle = suNoise(vSpot * 9.0) * 0.6 + suNoise(vSpot * 27.0) * 0.4;
diffuseColor.rgb *= 0.93 + 0.14 * mottle;
float on = dot(step(vec4(0.001), paint) * paint, smoothstep(vec4(0.42), vec4(0.56), vRegion));
float shadeKeep = dot(diffuseColor.rgb, vec3(0.45, 0.35, 0.2)) * 1.55;
diffuseColor.rgb = mix(diffuseColor.rgb, paintColor * (0.25 + shadeKeep), clamp(on, 0.0, 1.0) * 0.82);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
vec3 bumpAt = vSpot * 16.0; float b0 = suNoise(bumpAt);
vec3 slope = vec3(suNoise(bumpAt + vec3(.35,0,0)) - b0, suNoise(bumpAt + vec3(0,.35,0)) - b0, suNoise(bumpAt + vec3(0,0,.35)) - b0);
normal = normalize(normal - (viewMatrix * vec4(slope, 0.0)).xyz * 0.11);`);
  };
  material.customProgramCacheKey = () => "su-cortex";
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
