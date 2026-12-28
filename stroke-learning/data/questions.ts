import type { Side, SiteId } from "@/data/atlas";
export interface Question {
  id: string;
  prompt: string;
  /** ข้อมูลผู้ป่วยหรือสิ่งที่ตรวจพบ */
  scene?: string;
  options: string[];
  answer: number;
  explain: string;
  /** โจทย์อ่านภาพ */
  image?: { site: SiteId; side: Side; view: "front" | "left" | "right" | "base"; region?: "head" | "neck" | "full" };
}
