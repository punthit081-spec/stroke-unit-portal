import type { Formation } from './formations';

// แยกจาก ParticleStage เพื่อให้แผงควบคุมใช้ได้โดยไม่ต้องรอโหลด three.js
export interface Settings {
  count: number; attraction: number; link: number; noise: number; speed: number; formation: Formation | null;
}
export const DEFAULTS: Settings = { count: 50000, attraction: 20, link: 0.2, noise: 0.05, speed: 1, formation: null };
export const MAX_COUNT = 50000, MIN_COUNT = 2000;
