import "@testing-library/jest-dom/vitest";

// Node รุ่นใหม่มี localStorage ของตัวเองที่ยังใช้ไม่ได้และบังของ jsdom จึงใส่แบบเก็บในหน่วยความจำแทน
const store = new Map<string, string>();
Object.defineProperty(window, "localStorage", { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => { store.set(key, String(value)); }, removeItem: (key: string) => { store.delete(key); }, clear: () => store.clear()
} });
