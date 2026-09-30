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
  { href: "/simulator", label: "จำลอง Ischemia", english: "Simulator", icon: Activity },
  { href: "/cases", label: "ฝึกเคส", english: "Cases", icon: ClipboardList },
  { href: "/nihss", label: "NIHSS", english: "Training", icon: ListChecks },
  { href: "/nursing", label: "Stroke Nursing", english: "Care", icon: HeartPulse },
  { href: "/content-review", label: "Content Review", english: "Review", icon: FileSearch }
];

export function SidebarNavigation() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-screen w-72 shrink-0 border-r border-white/10 bg-med-night/[0.88] px-4 py-5 shadow-panel backdrop-blur-xl lg:sticky lg:top-0 lg:block">
      <Link href="/" className="focus-ring flex items-center gap-3 rounded-2xl px-3 py-3">
        <div className="grid size-11 place-items-center rounded-xl border border-med-cyan/30 bg-med-cyan/10 shadow-glow">
          <ShieldCheck className="size-5 text-med-cyan" aria-hidden />
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-med-cyan">Stroke Unit</p>
          <h1 className="text-base font-semibold text-white">Interactive Learning</h1>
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
                  ? "border-med-cyan/[0.45] bg-med-cyan/[0.12] text-white shadow-glow"
                  : "border-transparent text-slate-300 hover:border-white/10 hover:bg-white/[0.04] hover:text-white"
              )}
            >
              <Icon
                className={cn("size-5", isActive ? "text-med-cyan" : "text-slate-400 group-hover:text-med-cyan")}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.label}</span>
                <span className="block text-xs text-slate-400">{item.english}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 rounded-2xl border border-med-amber/20 bg-med-amber/[0.08] p-4 text-sm text-amber-100/90">
        <p className="font-semibold text-med-amber">Educational mode</p>
        <p className="mt-2 leading-6">
          เนื้อหานี้เป็น simulation เพื่อการเรียนรู้ ไม่แทน protocol โรงพยาบาลหรือการตัดสินใจของแพทย์
        </p>
      </div>
    </aside>
  );
}

export { navigationItems };
