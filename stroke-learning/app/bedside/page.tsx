import type { Metadata } from "next";
import { BedsideLesson } from "@/components/lesson/CareLessons";
export const metadata: Metadata = { title: "ดูแลข้างเตียง" };
export default function Page() { return <BedsideLesson />; }
