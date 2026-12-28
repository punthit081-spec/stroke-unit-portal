"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { LearningProgressProvider } from "@/components/learning/LearningProgressProvider";
import { lessons } from "@/data/lessons";
import { hasPassed } from "@/lib/learningProgress";
import { useLearningStore } from "@/stores/learningStore";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname().replace(/\/$/, "");
  const results = useLearningStore((state) => state.progress.results);
  return <LearningProgressProvider>
    <a href="#main-content" className="focus-ring sr-only fixed left-4 top-4 z-50 bg-white px-4 py-3 focus:not-sr-only">ข้ามไปเนื้อหาหลัก</a>
    <header className="sticky top-0 z-40 border-b border-ui-border bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="focus-ring text-lg font-semibold tracking-tight">Stroke E-learning</Link>
        {process.env.NEXT_PUBLIC_BASE_PATH && (
          // ออกจากบทเรียนกลับไปหน้าเว็บของหอ จึงต้องโหลดหน้าใหม่
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/index.html" className="focus-ring inline-flex min-h-11 items-center px-2 text-sm font-medium text-ui-brand hover:underline">กลับเว็บวอร์ด</a>
        )}
      </div>
      <nav aria-label="บทเรียน" className="mx-auto max-w-7xl overflow-x-auto px-2 sm:px-4 lg:px-6">
        <ul className="flex">{lessons.map((lesson) => {
          const active = pathname === lesson.href, passed = hasPassed(results[lesson.id]);
          return <li key={lesson.id} className="shrink-0"><Link href={lesson.href} aria-current={active ? "page" : undefined}
            className={`focus-ring flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-sm ${active ? "border-ui-brand font-semibold text-ui-heading" : "border-transparent text-ui-text hover:text-ui-brand"}`}>
            <span className="tabular-nums text-ui-subtle">{lesson.order}</span>{lesson.short}{passed && <Check className="size-4 text-[#0a7d4b]" aria-label="ผ่านแล้ว" />}
          </Link></li>;
        })}</ul>
      </nav>
    </header>
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-10 text-ui-heading outline-none sm:px-6 lg:px-8">{children}</main>
  </LearningProgressProvider>;
}
