"use client";

import { useMemo, useState } from "react";
import { HeartPulse } from "lucide-react";
import { NursingTopicCard } from "@/components/cards/NursingTopicCard";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { NursingCategory, NursingTopic } from "@/types/stroke";
import { cn } from "@/lib/utils";

const categories: { value: NursingCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "assessment", label: "Neuro signs" },
  { value: "airway", label: "Swallow/Airway" },
  { value: "hemodynamic", label: "BP" },
  { value: "postProcedure", label: "Post therapy" },
  { value: "mobility", label: "Mobility" },
  { value: "rehab", label: "Rehab" },
  { value: "education", label: "Education" },
  { value: "escalation", label: "Escalation" }
];

interface NursingClientProps {
  nursingTopics: NursingTopic[];
}

export function NursingClient({ nursingTopics }: NursingClientProps) {
  const [category, setCategory] = useState<NursingCategory | "all">("all");
  const filteredTopics = useMemo(
    () => (category === "all" ? nursingTopics : nursingTopics.filter((topic) => topic.category === category)),
    [category, nursingTopics]
  );

  if (nursingTopics.length === 0) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-ui-heading">No reviewed nursing content is published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          Nursing topics must be reviewed and published before they are shown to learners.
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-12 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10">
            <HeartPulse className="size-6 text-ui-brand" aria-hidden />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Stroke Unit Nursing</p>
            <h1 className="mt-2 text-3xl font-semibold text-ui-heading">Nursing management workstation</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-ui-text">
              รวมหัวข้อ bedside priorities สำหรับ Stroke Unit เช่น neuro signs, dysphagia, aspiration, BP,
              post-thrombolysis, post-EVT, fall prevention และ escalation warning signs
            </p>
          </div>
        </div>
      </GlassPanel>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setCategory(item.value)}
            aria-pressed={category === item.value}
            className={cn(
              "focus-ring shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition",
              category === item.value
                ? "border-ui-brand/[0.45] bg-ui-brand/[0.12] text-ui-heading shadow-glow"
                : "border-ui-border bg-ui-muted text-ui-text hover:border-ui-brand/25"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        {filteredTopics.map((topic) => (
          <NursingTopicCard key={topic.id} topic={topic} />
        ))}
      </section>
    </div>
  );
}
