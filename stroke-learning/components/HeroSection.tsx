"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Brain, ClipboardList, Map } from "lucide-react";
import { useState } from "react";
import { Brain3D } from "@/components/brain/Brain3D";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";

interface HeroSectionProps {
  strokeTerritories: StrokeTerritory[];
  stats: {
    territories: number;
    cases: number;
    nihssItems: number;
  };
}

export function HeroSection({ strokeTerritories, stats }: HeroSectionProps) {
  const [selectedId, setSelectedId] = useState<TerritoryId>("left-mca");
  const selected = strokeTerritories.find((territory) => territory.id === selectedId) ?? strokeTerritories[0];

  if (!selected) {
    return (
      <section className="relative overflow-hidden rounded-[2rem] border border-ui-brand/20 bg-ui-surface p-5 shadow-glow sm:p-8 lg:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ui-brand">Stroke Unit Simulation</p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-ui-heading sm:text-5xl lg:text-6xl">
          Stroke Unit Interactive Learning Platform
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-8 text-ui-text sm:text-lg">
          Reviewed and published content is required before the learning workspace can render.
        </p>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-ui-brand/20 bg-ui-surface p-5 shadow-glow sm:p-8 lg:p-10">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-ui-brand to-transparent opacity-70" />
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="min-w-0"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-ui-brand/25 bg-ui-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-ui-brand">
            <Brain className="size-4" aria-hidden />
            Stroke Unit Simulation
          </div>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-ui-heading sm:text-5xl lg:text-6xl">
            Stroke Unit Interactive Learning Platform
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-ui-text sm:text-lg">
            แพลตฟอร์มเรียนรู้ stroke localization, vascular territories, NIHSS reasoning และ nursing management
            แบบ interactive สำหรับทีม Stroke Unit และผู้เรียนสายสุขภาพ
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/simulator"
              className="focus-ring inline-flex items-center gap-2 rounded-xl bg-ui-brand px-5 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-ui-brandHover"
            >
              Start Simulation
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/territories"
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-ui-border bg-ui-muted px-5 py-3 text-sm font-semibold text-ui-heading transition hover:border-ui-brand/40"
            >
              <Map className="size-4" aria-hidden />
              Explore Territories
            </Link>
            <Link
              href="/cases"
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-ui-border bg-ui-muted px-5 py-3 text-sm font-semibold text-ui-heading transition hover:border-ui-brand/40"
            >
              <ClipboardList className="size-4" aria-hidden />
              Practice Cases
            </Link>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {[
              [String(stats.territories), "territory regions"],
              [String(stats.cases), "fictional cases"],
              [String(stats.nihssItems), "NIHSS items"]
            ].map(([value, label]) => (
              <div key={label} className="rounded-2xl border border-ui-border bg-ui-muted p-4">
                <p className="text-2xl font-semibold text-ui-heading">{value}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-ui-subtle">{label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.05 }}
        >
          <Brain3D
            territories={strokeTerritories}
            selectedId={selectedId}
            onSelect={setSelectedId}
            compact
          />
          <GlassPanel className="mt-4 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ui-brand">Live teaching focus</p>
            <h2 className="mt-2 text-lg font-semibold text-ui-heading">
              {selected.titleThai} <span className="text-sm text-ui-subtle">({selected.shortLabel})</span>
            </h2>
            <p className="mt-2 text-sm leading-6 text-ui-text">{selected.summary}</p>
          </GlassPanel>
        </motion.div>
      </div>
    </section>
  );
}
