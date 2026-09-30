"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { navigationItems } from "@/components/layout/SidebarNavigation";

export function TopBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-ui-border bg-ui-surface px-4 py-3 backdrop-blur-xl lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10 lg:hidden">
            <ShieldCheck className="size-5 text-ui-brand" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">
              Stroke Unit Learning Platform
            </p>
            <p className="truncate text-sm text-ui-text">Thai-first neurovascular simulation workspace</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
        {process.env.NEXT_PUBLIC_BASE_PATH && (
          // Full navigation leaves the learning app and returns to the Express portal.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/index.html" className="focus-ring rounded-xl border border-ui-border px-3 py-2 text-sm text-ui-heading hover:bg-ui-muted">
            กลับเว็บวอร์ด
          </a>
        )}
        <div className="hidden items-center gap-2 rounded-full border border-ui-border bg-ui-muted px-3 py-2 text-xs text-ui-text xl:flex">
          <Bell className="size-4 text-amber-800" aria-hidden />
          Expert review flags enabled
        </div>
        </div>
      </div>

      <nav aria-label="Mobile navigation" className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname === `${item.href}/`;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "focus-ring flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition",
                isActive
                  ? "border-ui-brand/[0.45] bg-ui-brand/[0.15] text-ui-heading"
                  : "border-ui-border bg-ui-muted text-ui-text"
              )}
            >
              <Icon className="size-4" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
