import type { Metadata } from "next";
import { BrainLesson } from "@/components/lesson/BrainLesson";
export const metadata: Metadata = { title: "สมองและหลอดเลือด" };
export default function Page() { return <BrainLesson />; }
