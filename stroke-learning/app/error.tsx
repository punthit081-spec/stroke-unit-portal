"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { GlassPanel } from "@/components/ui/GlassPanel";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <GlassPanel className="p-5">
      <div className="flex items-start gap-4">
        <div className="grid size-12 place-items-center rounded-xl border border-med-amber/25 bg-med-amber/10">
          <AlertTriangle className="size-6 text-amber-800" aria-hidden />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-800">Content loading error</p>
          <h1 className="mt-2 text-2xl font-semibold text-ui-heading">This module could not be loaded.</h1>
          <p className="mt-3 text-sm leading-7 text-ui-text">
            Please retry. If the problem continues, review the content adapter or local content source.
          </p>
          <button
            type="button"
            onClick={reset}
            className="focus-ring mt-4 inline-flex items-center gap-2 rounded-xl border border-ui-brand/25 bg-ui-brand/10 px-4 py-3 text-sm font-semibold text-ui-heading transition hover:border-ui-brand/45"
          >
            <RotateCcw className="size-4 text-ui-brand" aria-hidden />
            Retry
          </button>
        </div>
      </div>
    </GlassPanel>
  );
}
