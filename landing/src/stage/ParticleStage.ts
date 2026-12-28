import {
  BufferAttribute, BufferGeometry, Camera, DataTexture, FloatType, GLSL3, Group, HalfFloatType, LineSegments, Matrix4, Mesh,
  NearestFilter, PerspectiveCamera, PlaneGeometry, Points, Raycaster, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget, type IUniform
} from 'three';
import { createFormation, createLinks, FORMATIONS, REGIONS, type Formation } from './formations';
import { DEFAULTS, MAX_COUNT, MIN_COUNT, type Settings } from './settings';
import { linkFragment, linkVertex, pointFragment, pointVertex, quadVertex, simulationFragment } from './shaders';

// มุมมองของแต่ละตอน: [หมุนต่อวินาที, มุมเงย, ความเข้มของเส้นเชื่อม, ระยะที่จุดลอยเอง]
// ฉากแรกยังไม่มีรูปทรงให้รักษา จุดจึงลอยได้ไกลที่สุด
const VIEWS: Record<Formation, [number, number, number, number]> = {
  random: [0.16, 0.1, 0.1, 0.3], network: [0.18, 0.12, 0.34, 0.04], brain: [0.24, 0.16, 0.03, 0.03], knot: [0.3, -0.35, 0.02, 0.04],
  helix: [0.5, 0.08, 0.04, 0.03], cube: [0.24, 0.46, 0.05, 0.02], wordmark: [0, 0, 0.03, 0]
};
const LINK_NODES = 1300, LINK_NEIGHBOURS = 3, FIELD_OF_VIEW = 35;
type Uniforms = Record<string, IUniform>;

export class ParticleStage {
  private renderer: WebGLRenderer;
  private camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40);
  private scene = new Scene();
  private group = new Group();
  private simulationScene = new Scene();
  private simulationMaterial: ShaderMaterial;
  private pointMaterial: ShaderMaterial;
  private linkMaterial: ShaderMaterial;
  private points: Points;
  private links: LineSegments;
  private targets: [WebGLRenderTarget, WebGLRenderTarget];
  private textures = new Map<Formation, DataTexture>();
  private linkCache = new Map<Formation, BufferAttribute>();
  private linkedTo: Formation | null = null;
  private side: number;
  private narrow: boolean;

  private settings: Settings = { ...DEFAULTS };
  private adaptiveCount: number;
  private progress = 0;
  private shifts: [number, number][] = [[0, 0]];
  private opacity = 1;
  private yaw = -0.7;
  private pitch = 0;
  private spin = new Vector2();
  private pointer = new Vector2();
  private pointerWanted = 0;
  private wave = { age: -1 };
  private focus = 0;
  private region = 0;
  private paused = false;
  private frame = 0;
  private last = 0;
  private slowness: number[] = [];
  private raycaster = new Raycaster();
  private listeners = new Set<(count: number) => void>();
  private cleanup: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.renderer.sortObjects = false;
    const gl = this.renderer.getContext();
    const type = gl.getExtension('EXT_color_buffer_float') ? FloatType : gl.getExtension('EXT_color_buffer_half_float') ? HalfFloatType : null;
    if (!type || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 3) {
      this.renderer.dispose();
      throw new Error('GPU รองรับการคำนวณอนุภาคไม่พอ');
    }

    this.narrow = innerWidth < 900;
    const light = this.narrow || (navigator.hardwareConcurrency || 8) <= 4;
    this.side = Math.ceil(Math.sqrt(MAX_COUNT));
    this.adaptiveCount = light ? 18000 : MAX_COUNT;

    const makeTarget = () => new WebGLRenderTarget(this.side, this.side, {
      count: 2, type, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false
    });
    this.targets = [makeTarget(), makeTarget()];

    const shared: Uniforms = {
      uPosition: { value: null }, uFrom: { value: null }, uTo: { value: null }, uMix: { value: 0 }, uPointer: { value: 0 },
      uRayOrigin: { value: new Vector3(0, 0, 9) }, uRayDirection: { value: new Vector3(0, 0, -1) }
    };
    const visual: Uniforms = { uSide: { value: this.side }, uShift: { value: 0 }, uShiftY: { value: 0 }, uOpacity: { value: 1 } };
    this.simulationMaterial = new ShaderMaterial({
      glslVersion: GLSL3, vertexShader: quadVertex, fragmentShader: simulationFragment, depthTest: false, depthWrite: false,
      uniforms: {
        ...shared, uVelocity: { value: null }, uTime: { value: 0 }, uDelta: { value: 0 }, uAttraction: { value: 0 }, uNoise: { value: 0 }, uDrift: { value: 0 },
        uWaveAge: { value: -1 }, uWaveOrigin: { value: new Vector3() }, uSnap: { value: true }
      }
    });
    this.simulationScene.add(new Mesh(new PlaneGeometry(2, 2), this.simulationMaterial));
    this.simulationScene.children[0].frustumCulled = false;

    const drawing = { glslVersion: GLSL3, transparent: true, depthTest: false, depthWrite: false } as const;
    this.pointMaterial = new ShaderMaterial({
      ...drawing, vertexShader: pointVertex, fragmentShader: pointFragment,
      uniforms: { ...shared, ...visual, uSize: { value: 1 }, uCenter: { value: 5 }, uFocus: { value: 0 }, uRegion: { value: 0 } }
    });
    this.linkMaterial = new ShaderMaterial({
      ...drawing, vertexShader: linkVertex, fragmentShader: linkFragment,
      uniforms: { ...shared, ...visual, uLink: { value: 0.2 }, uLinkBase: { value: 0.1 } }
    });

    // ตำแหน่งจริงอยู่ในเท็กซ์เจอร์ ช่อง position มีไว้ให้ three.js รู้จำนวนเท่านั้น
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Uint8Array(this.side * this.side), 1));
    this.points = new Points(geometry, this.pointMaterial);
    this.links = new LineSegments(new BufferGeometry(), this.linkMaterial);
    this.points.frustumCulled = this.links.frustumCulled = false;
    this.group.add(this.links, this.points);
    this.scene.add(this.group);

    this.resize();
    this.listen();
    this.frame = requestAnimationFrame(this.tick);
  }

  /* ---------- คำสั่งจากหน้าเว็บ ---------- */

  setProgress(progress: number) { this.progress = Math.min(FORMATIONS.length - 1, Math.max(0, progress)); this.wake(); }
  setShifts(shifts: [number, number][]) { this.shifts = shifts; this.wake(); }
  setOpacity(opacity: number) { this.opacity = opacity; this.wake(); }
  setRegion(region: keyof typeof REGIONS | null) { if (region) this.region = REGIONS[region]; this.focusWanted = region ? 1 : 0; this.wake(); }
  private focusWanted = 0;

  setSettings(settings: Settings) {
    if (settings.count !== this.settings.count) { this.adaptiveCount = MAX_COUNT; this.slowness = []; }
    this.settings = settings;
    this.report();
    this.wake();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.last = 0;
    this.wake();
  }

  onCount(listener: (count: number) => void) {
    this.listeners.add(listener);
    listener(this.count);
    return () => { this.listeners.delete(listener); };
  }

  private get count() { return Math.round(Math.min(this.settings.count, this.adaptiveCount)); }
  private report() { this.listeners.forEach((listener) => listener(this.count)); }

  // หยุดภาพแล้วยังต้องวาดใหม่เมื่อเลื่อนหน้า แต่ไม่วาดต่อเนื่อง
  private wake() { if (!this.frame && !document.hidden) this.frame = requestAnimationFrame(this.tick); }

  /* ---------- รูปทรง ---------- */

  private texture(name: Formation) {
    let texture = this.textures.get(name);
    if (!texture) {
      texture = new DataTexture(createFormation(name, this.side * this.side, this.narrow), this.side, this.side, RGBAFormat, FloatType);
      texture.needsUpdate = true;
      this.textures.set(name, texture);
    }
    return texture;
  }

  private connect(name: Formation) {
    if (this.linkedTo === name) return;
    this.linkedTo = name;
    let attribute = this.linkCache.get(name);
    if (!attribute) {
      attribute = new BufferAttribute(createLinks(this.texture(name).image.data as Float32Array, LINK_NODES, LINK_NEIGHBOURS), 3);
      this.linkCache.set(name, attribute);
    }
    this.links.geometry.setAttribute('position', attribute);
  }

  // เตรียมรูปถัดไปตอนเครื่องว่าง หน้าจอจึงไม่สะดุดเมื่อเลื่อนถึง
  prepare() {
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 60));
    const next = () => {
      const name = FORMATIONS.find((formation) => !this.textures.has(formation));
      if (!name) return;
      this.texture(name);
      idle(next);
    };
    idle(next);
  }

  /* ---------- วาดทีละเฟรม ---------- */

  private tick = (time: number) => {
    this.frame = 0;
    const elapsed = this.last ? (time - this.last) / 1000 : 1 / 60;
    this.last = time;
    const delta = Math.min(elapsed, 1 / 30);
    if (!this.paused) this.adapt(elapsed * 1000);

    const from = Math.min(FORMATIONS.length - 2, Math.floor(this.progress)), blend = this.progress - from;
    const chosen = this.settings.formation;
    const nearest = chosen ?? FORMATIONS[Math.round(this.progress)];
    const uniforms = this.simulationMaterial.uniforms;
    uniforms.uFrom.value = this.texture(chosen ?? FORMATIONS[from]);
    uniforms.uTo.value = this.texture(chosen ?? FORMATIONS[from + 1]);
    uniforms.uMix.value = chosen ? 1 : blend;
    // ในช่องทดลอง คนปรับ noise เอง จึงไม่บวกการลอยเพิ่ม
    uniforms.uDrift.value = chosen ? 0 : VIEWS[FORMATIONS[from]][3] * (1 - blend) + VIEWS[FORMATIONS[from + 1]][3] * blend;
    this.connect(nearest);

    this.turn(delta, chosen, from, blend);
    this.aim(delta);

    const visual = this.pointMaterial.uniforms, link = this.linkMaterial.uniforms;
    const [x0, y0] = this.shiftAt(from), [x1, y1] = this.shiftAt(from + 1);
    const ease = blend * blend * (3 - 2 * blend);
    visual.uShift.value = x0 + (x1 - x0) * ease;
    visual.uShiftY.value = y0 + (y1 - y0) * ease;
    visual.uOpacity.value = this.opacity;
    visual.uRegion.value = this.region;
    this.focus += (this.focusWanted - this.focus) * (this.paused ? 1 : 1 - Math.exp(-6 * delta));
    visual.uFocus.value = this.focus;
    const wantedLinks = VIEWS[nearest][2];
    link.uLinkBase.value += (wantedLinks - link.uLinkBase.value) * (this.paused ? 1 : 1 - Math.exp(-3 * delta));
    link.uLink.value = this.settings.link;

    this.points.geometry.setDrawRange(0, this.count);
    this.simulate(delta * this.settings.speed);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);

    if (!this.paused && !document.hidden) this.frame = requestAnimationFrame(this.tick);
  };

  private shiftAt(index: number) { return this.shifts[Math.min(index, this.shifts.length - 1)]; }

  private started = false;
  private simulate(delta: number) {
    const [read, write] = this.targets, uniforms = this.simulationMaterial.uniforms;
    uniforms.uPosition.value = read.textures[0];
    uniforms.uVelocity.value = read.textures[1];
    uniforms.uSnap.value = this.paused || !this.started;
    uniforms.uDelta.value = delta;
    uniforms.uTime.value += delta;
    uniforms.uAttraction.value = this.settings.attraction;
    uniforms.uNoise.value = this.settings.noise;
    if (this.wave.age >= 0) { this.wave.age += delta; if (this.wave.age > 3.5) this.wave.age = -1; }
    uniforms.uWaveAge.value = this.wave.age;
    this.renderer.setRenderTarget(write);
    this.renderer.render(this.simulationScene, this.camera);
    uniforms.uPosition.value = write.textures[0];
    this.targets = [write, read];
    this.started = true;
  }

  private turn(delta: number, chosen: Formation | null, from: number, blend: number) {
    const a = VIEWS[chosen ?? FORMATIONS[from]], b = VIEWS[chosen ?? FORMATIONS[from + 1]];
    if (!this.paused) this.yaw += (a[0] + (b[0] - a[0]) * blend) * delta * this.settings.speed + this.spin.x * delta;
    this.pitch = (this.pitch + this.spin.y * delta) * (this.dragging ? 1 : Math.exp(-0.5 * delta));
    this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));
    if (!this.dragging) this.spin.multiplyScalar(Math.exp(-2.6 * delta));
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    // ชื่อหอผู้ป่วยต้องหันหน้าเข้าหาคนอ่าน
    const facing = chosen ? (chosen === 'wordmark' ? 1 : 0) : from === FORMATIONS.length - 2 ? Math.min(1, blend * 1.25) : 0;
    if (facing === 1 && !this.dragging) this.yaw *= Math.exp(-3 * delta);
    this.group.rotation.set(a[1] + (b[1] - a[1]) * blend + this.pitch, this.yaw * (1 - facing * (this.dragging ? 0 : 0.85)), 0);
    this.group.updateMatrixWorld();
  }

  private inverse = new Matrix4();
  private aim(delta: number) {
    const uniforms = this.simulationMaterial.uniforms;
    const pointer = uniforms.uPointer;
    pointer.value += (this.pointerWanted - pointer.value) * (1 - Math.exp(-8 * delta));
    const visual = this.pointMaterial.uniforms;
    this.raycaster.setFromCamera(new Vector2(this.pointer.x - visual.uShift.value, this.pointer.y - visual.uShiftY.value), this.camera as Camera);
    this.inverse.copy(this.group.matrixWorld).invert();
    uniforms.uRayOrigin.value.copy(this.raycaster.ray.origin).applyMatrix4(this.inverse);
    uniforms.uRayDirection.value.copy(this.raycaster.ray.direction).transformDirection(this.inverse);
  }

  // เครื่องช้า: ลดความละเอียดและจำนวนจุดลงทีละขั้น ถ้ายังช้ามากให้หยุดภาพ
  private adapt(milliseconds: number) {
    if (milliseconds > 400) return;
    this.slowness.push(milliseconds);
    if (this.slowness.length < 40) return;
    const average = this.slowness.reduce((sum, value) => sum + value, 0) / this.slowness.length;
    this.slowness = [];
    if (average <= 24) return;
    const ratio = this.renderer.getPixelRatio();
    if (ratio > 1) this.renderer.setPixelRatio(Math.max(1, ratio * 0.75));
    this.adaptiveCount = Math.max(MIN_COUNT, Math.round(this.count * (average > 50 ? 0.4 : 0.7)));
    this.size();
    this.report();
    if (this.adaptiveCount === MIN_COUNT && average > 90) this.setPaused(true);
  }

  private size() {
    const ratio = this.renderer.getPixelRatio(), distance = this.camera.position.z;
    // จุดน้อยลงให้ใหญ่ขึ้นเล็กน้อย รูปทรงจึงยังอ่านออก
    this.pointMaterial.uniforms.uSize.value = 2.15 * ratio * distance * Math.pow(MAX_COUNT / this.count, 0.22);
    this.pointMaterial.uniforms.uCenter.value = distance;
  }

  /* ---------- ขนาดจอและตัวชี้ ---------- */

  private resize = () => {
    const width = this.canvas.clientWidth, height = this.canvas.clientHeight;
    if (!width || !height) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const slope = Math.tan((FIELD_OF_VIEW / 2) * Math.PI / 180);
    this.camera.position.z = Math.max(1.55 / slope, 1.25 / (slope * this.camera.aspect));
    this.camera.updateProjectionMatrix();
    this.size();
    const narrow = innerWidth < 900;
    if (narrow !== this.narrow) {
      this.narrow = narrow;
      this.textures.get('wordmark')?.dispose();
      this.textures.delete('wordmark');
      this.linkCache.delete('wordmark');
      this.linkedTo = null;
    }
    this.wake();
  };

  private dragging = false;
  private listen() {
    let start: { x: number; y: number; id: number } | null = null, lastMove = { x: 0, y: 0, time: 0 };
    const on = <K extends keyof WindowEventMap>(type: K, run: (event: WindowEventMap[K]) => void, target: EventTarget = window) => {
      target.addEventListener(type, run as EventListener, { passive: true });
      this.cleanup.push(() => target.removeEventListener(type, run as EventListener));
    };
    const place = (event: PointerEvent) => {
      this.pointer.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    };
    on('pointermove', (event) => {
      place(event);
      this.pointerWanted = 1;
      if (!start || event.pointerId !== start.id) return;
      if (!this.dragging && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return;
      this.dragging = true;
      document.documentElement.classList.add('is-dragging');
      const seconds = Math.max(0.008, (event.timeStamp - lastMove.time) / 1000);
      const dx = (event.clientX - lastMove.x) * 0.0055, dy = (event.clientY - lastMove.y) * 0.0055;
      this.yaw += dx;
      this.pitch += dy;
      this.spin.set(dx / seconds, dy / seconds).clampLength(0, 4);
      lastMove = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (this.paused) { this.spin.set(0, 0); this.wake(); }
    });
    on('pointerdown', (event) => {
      if (event.button !== 0 || !(event.target as Element).matches?.('[data-stage]')) return;
      place(event);
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
      lastMove = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      this.spin.set(0, 0);
    });
    const release = (event: PointerEvent, cancelled: boolean) => {
      if (start?.id === event.pointerId) {
        if (!this.dragging && !cancelled) this.propagate();
        if (event.timeStamp - lastMove.time > 80) this.spin.set(0, 0);
        start = null;
        this.dragging = false;
        document.documentElement.classList.remove('is-dragging');
      }
      if (event.pointerType !== 'mouse') this.pointerWanted = 0;
    };
    on('pointerup', (event) => release(event, false));
    on('pointercancel', (event) => release(event, true));
    on('pointerleave' as keyof WindowEventMap, () => { this.pointerWanted = 0; }, document.documentElement);
    on('resize', this.resize);
    on('visibilitychange' as keyof WindowEventMap, () => { this.last = 0; this.wake(); }, document);
    this.canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.dispose(); });
  }

  propagate() {
    if (this.paused) return;
    const { uRayOrigin, uRayDirection, uWaveOrigin } = this.simulationMaterial.uniforms;
    this.aim(1);
    const origin = uRayOrigin.value as Vector3, direction = uRayDirection.value as Vector3;
    uWaveOrigin.value.copy(direction).multiplyScalar(-origin.dot(direction)).add(origin);
    this.wave.age = 0;
  }

  dispose() {
    cancelAnimationFrame(this.frame);
    this.paused = true;
    this.wake = () => {};
    this.cleanup.forEach((run) => run());
    this.canvas.hidden = true;
  }
}
