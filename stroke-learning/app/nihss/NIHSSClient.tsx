"use client";

import { useState } from "react";
import { ListChecks } from "lucide-react";
import { NIHSSItemCard } from "@/components/cards/NIHSSItemCard";
import { GlassPanel } from "@/components/ui/GlassPanel";
import type { NIHSSItem } from "@/types/stroke";

interface NIHSSClientProps {
  nihssItems: NIHSSItem[];
}

export function NIHSSClient({ nihssItems }: NIHSSClientProps) {
  const [expandedId, setExpandedId] = useState(nihssItems[0]?.id ?? "");

  if (nihssItems.length === 0) {
    return (
      <GlassPanel className="p-5">
        <h1 className="text-2xl font-semibold text-ui-heading">No reviewed NIHSS content is published yet.</h1>
        <p className="mt-3 text-sm leading-7 text-ui-text">
          NIHSS content must be reviewed and published before it is shown to learners.
        </p>
      </GlassPanel>
    );
  }

  return (
    <div className="space-y-6">
      <GlassPanel className="p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-12 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10">
            <ListChecks className="size-6 text-ui-brand" aria-hidden />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">NIHSS learning module</p>
            <h1 className="mt-2 text-3xl font-semibold text-ui-heading">NIHSS reasoning and common mistakes</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-ui-text">
              ทบทวน NIHSS items พร้อมข้อควรระวังในการแปลผลและ localization relevance
              โดยไม่แทน official NIHSS certification หรือ scoring manual
            </p>
          </div>
        </div>
      </GlassPanel>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {nihssItems.map((item) => (
            <NIHSSItemCard
              key={item.id}
              item={item}
              expanded={expandedId === item.id}
              onToggle={() => setExpandedId((current) => (current === item.id ? "" : item.id))}
            />
          ))}
        </div>
        <GlassPanel className="h-fit p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">Boundary</p>
          <h2 className="mt-2 text-xl font-semibold text-ui-heading">Not official certification</h2>
          <p className="mt-3 text-sm leading-7 text-ui-text">
            หน้านี้ช่วยให้ผู้เรียนเข้าใจ clinical reasoning, common errors และ localization clues
            แต่การให้คะแนนจริงควรใช้เอกสารและการอบรม NIHSS ที่เป็นทางการ
          </p>
          <div className="mt-5 grid gap-3">
            {["Separate aphasia from dysarthria", "Do not confuse neglect with field cut", "Document exam limitations"].map(
              (tip) => (
                <div key={tip} className="rounded-xl border border-ui-border bg-ui-muted p-3 text-sm text-ui-text">
                  {tip}
                </div>
              )
            )}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
