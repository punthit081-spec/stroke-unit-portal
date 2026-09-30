import type { ReactNode } from "react";
import { SidebarNavigation } from "@/components/layout/SidebarNavigation";
import { TopBar } from "@/components/layout/TopBar";
import { LearningProgressProvider } from "@/components/learning/LearningProgressProvider";
import { ModuleLearningPanel } from "@/components/learning/ModuleLearningPanel";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <LearningProgressProvider>
    <div className="min-h-screen text-slate-100">
      <a href="#main-content" className="focus-ring sr-only fixed left-4 top-4 z-50 rounded-xl bg-med-night px-4 py-3 text-white focus:not-sr-only">ข้ามไปเนื้อหาหลัก</a>
      <div className="pointer-events-none fixed inset-0 medical-grid opacity-60" aria-hidden />
      <div className="relative flex min-h-screen">
        <SidebarNavigation />
        <div className="min-w-0 flex-1">
          <TopBar />
          <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}<ModuleLearningPanel /></main>
        </div>
      </div>
    </div>
    </LearningProgressProvider>
  );
}
