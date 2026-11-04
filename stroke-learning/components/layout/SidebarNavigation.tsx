"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Brain,
  ClipboardList,
  FileSearch,
  HeartPulse,
  Home,
  ListChecks,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigationItems = [
  { href: "/", label: "ศูนย์เรียนรู้", english: "Overview", icon: Home },
  { href: "/territories", label: "แผนที่หลอดเลือด", english: "Territories", icon: Brain },
  { href: "/atlas", label: "Specialist Brain Atlas", english: "3D Anatomy Preview", icon: Brain },
  { href: "/simulator", label: "จำลอง Ischemia", english: "Simulator", icon: Activity },
  { href: "/cases", label: "ฝึกเคส", english: "Cases", icon: ClipboardList },
  { href: "/nihss", label: "NIHSS", english: "Training", icon: ListChecks },
  { href: "/nursing", label: "Stroke Nursing", english: "Care", icon: HeartPulse },
  { href: "/content-review", label: "Content Review", english: "Review", icon: FileSearch }
];

export function SidebarNavigation() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-screen w-72 shrink-0 overflow-y-auto clinical-scrollbar border-r border-ui-border bg-ui-surface px-4 py-5 shadow-panel backdrop-blur-xl lg:sticky lg:top-0 lg:block">
      <Link href="/" className="focus-ring flex items-center gap-3 rounded-2xl px-3 py-3">
        <div className="grid size-11 place-items-center rounded-xl border border-ui-brand/30 bg-ui-brand/10 shadow-glow">
          <ShieldCheck className="size-5 text-ui-brand" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-ui-brand">Stroke Unit</p>
          <h1 className="text-base font-semibold text-ui-heading">Interactive Learning</h1>
        </div>
      </Link>

      <nav aria-label="Primary navigation" className="mt-8 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname === `${item.href}/`;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "focus-ring group flex items-center gap-3 rounded-xl border px-3 py-3 transition duration-200",
                isActive
                  ? "border-ui-brand/[0.45] bg-ui-brand/[0.12] text-ui-heading shadow-glow"
                  : "border-transparent text-ui-text hover:border-ui-border hover:bg-ui-muted hover:text-ui-heading"
              )}
            >
              <Icon
                className={cn("size-5", isActive ? "text-ui-brand" : "text-ui-subtle group-hover:text-ui-brand")}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="block text-xs text-ui-subtle">{item.english}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 rounded-2xl border border-med-amber/20 bg-med-amber/[0.08] p-4 text-sm text-amber-800">
        <p className="font-semibold text-amber-800">Educational mode</p>
        <p className="mt-2 leading-6">
          เนื้อหานี้เป็น simulation เพื่อการเรียนรู้ ไม่แทน protocol โรงพยาบาลหรือการตัดสินใจของแพทย์
        </p>
      </div>
    </aside>
  );
}

export { navigationItems };
