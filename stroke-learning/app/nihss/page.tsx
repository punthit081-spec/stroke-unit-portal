import type { Metadata } from "next";
import { NihssLesson } from "@/components/lesson/NihssLesson";
export const metadata: Metadata = { title: "ฝึกให้คะแนน NIHSS" };
export default function Page() { return <NihssLesson />; }
