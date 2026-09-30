"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clipboard, Copy, Download, FileJson, Search, SlidersHorizontal, TextCursorInput } from "lucide-react";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/utils";
import { itemMatchesQuery, reviewModules, reviewStatuses } from "@/lib/content/medicalContentReview";
import type { NormalizedMedicalContentItem, ReviewDashboardModule, ReviewDashboardStatus } from "@/types/medicalContent";

interface ContentReviewDashboardProps {
  items: NormalizedMedicalContentItem[];
}

const statusStyles: Record<ReviewDashboardStatus, string> = {
  pending: "border-med-amber/30 bg-med-amber/10 text-med-amber",
  reviewed: "border-med-mint/30 bg-med-mint/10 text-med-mint",
  needs_revision: "border-med-artery/30 bg-med-artery/10 text-rose-100",
  uncertain: "border-med-blue/30 bg-med-blue/10 text-med-cyan"
};

const LOCAL_STATUS_STORAGE_KEY = "stroke-content-review-status-overrides-v1";

type StatusOverrides = Record<string, ReviewDashboardStatus>;

function contentItemKey(item: Pick<NormalizedMedicalContentItem, "id" | "module">) {
  return `${item.module}-${item.id}`;
}

function isReviewDashboardStatus(value: unknown): value is ReviewDashboardStatus {
  return reviewStatuses.includes(value as ReviewDashboardStatus);
}

function copyPayload(payload: unknown) {
  const text = JSON.stringify(payload, null, 2);

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    return navigator.clipboard.writeText(text);
  }

  return Promise.reject(new Error("Clipboard API is not available in this browser."));
}

function downloadJsonFile(filename: string, payload: unknown) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function ContentList({ title, values, emptyText, lightMode }: { title: string; values: string[]; emptyText: string; lightMode: boolean }) {
  return (
    <section>
      <h4 className={cn("text-sm font-semibold", lightMode ? "text-slate-950" : "text-white")}>{title}</h4>
      {values.length > 0 ? (
        <ul className={cn("mt-2 space-y-2 text-sm leading-6", lightMode ? "text-slate-700" : "text-slate-300")}>
          {values.map((value) => (
            <li key={value} className="flex gap-2">
              <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", lightMode ? "bg-cyan-700" : "bg-med-cyan")} />
              <span>{value}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={cn("mt-2 text-sm", lightMode ? "text-slate-500" : "text-slate-500")}>{emptyText}</p>
      )}
    </section>
  );
}

export function ContentReviewDashboard({ items }: ContentReviewDashboardProps) {
  const [query, setQuery] = useState("");
  const [moduleFilter, setModuleFilter] = useState<ReviewDashboardModule | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ReviewDashboardStatus | "all">("all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [comfortableMode, setComfortableMode] = useState(true);
  const [largeText, setLargeText] = useState(false);
  const [lightMode, setLightMode] = useState(false);
  const [copiedLabel, setCopiedLabel] = useState("");
  const [statusOverrides, setStatusOverrides] = useState<StatusOverrides>({});
  const [overridesLoaded, setOverridesLoaded] = useState(false);
  const [storageWarning, setStorageWarning] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      try {
        const rawOverrides = window.localStorage.getItem(LOCAL_STATUS_STORAGE_KEY);
        const parsed = rawOverrides ? JSON.parse(rawOverrides) : {};

        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const validOverrides = Object.entries(parsed).reduce<StatusOverrides>((overrides, [key, value]) => {
            if (isReviewDashboardStatus(value)) {
              overrides[key] = value;
            }
            return overrides;
          }, {});

          setStatusOverrides(validOverrides);
        }
      } catch {
        setStatusOverrides({});
        setStorageWarning("อ่านสถานะที่บันทึกไว้ไม่ได้ การแก้ไขยังทำได้ในหน้านี้ และส่งออกเป็น JSON ได้");
      } finally {
        setOverridesLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const sourceItemByKey = useMemo(
    () => new Map(items.map((item) => [contentItemKey(item), item])),
    [items]
  );

  const effectiveItems = useMemo(
    () =>
      items.map((item) => {
        const override = statusOverrides[contentItemKey(item)];
        return override ? { ...item, reviewStatus: override } : item;
      }),
    [items, statusOverrides]
  );

  const changedItems = useMemo(
    () =>
      effectiveItems.filter((item) => {
        const sourceItem = sourceItemByKey.get(contentItemKey(item));
        return sourceItem ? item.reviewStatus !== sourceItem.reviewStatus : false;
      }),
    [effectiveItems, sourceItemByKey]
  );

  const filteredItems = useMemo(
    () =>
      effectiveItems.filter((item) => {
        const moduleMatches = moduleFilter === "all" || item.module === moduleFilter;
        const statusMatches = statusFilter === "all" || item.reviewStatus === statusFilter;

        return moduleMatches && statusMatches && itemMatchesQuery(item, query);
      }),
    [effectiveItems, moduleFilter, query, statusFilter]
  );

  const countsByStatus = useMemo(
    () =>
      reviewStatuses.reduce<Record<ReviewDashboardStatus, number>>(
        (counts, status) => ({
          ...counts,
          [status]: effectiveItems.filter((item) => item.reviewStatus === status).length
        }),
        {
          pending: 0,
          reviewed: 0,
          needs_revision: 0,
          uncertain: 0
        }
      ),
    [effectiveItems]
  );

  const toggleExpanded = (id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const updateLocalStatus = (itemKey: string, sourceStatus: ReviewDashboardStatus, nextStatus: ReviewDashboardStatus) => {
    if (!overridesLoaded) return;
    const next = { ...statusOverrides };
    if (nextStatus === sourceStatus) delete next[itemKey];
    else next[itemKey] = nextStatus;
    setStatusOverrides(next);
    try {
      window.localStorage.setItem(LOCAL_STATUS_STORAGE_KEY, JSON.stringify(next));
      setStorageWarning("");
    } catch {
      setStorageWarning("บันทึกลงเบราว์เซอร์ไม่ได้ การแก้ไขจะหายเมื่อโหลดหน้าใหม่ กรุณาใช้ Export changed JSON เพื่อเก็บงาน");
    }
  };

  const handleCopy = async (label: string, payload: unknown) => {
    try {
      await copyPayload(payload);
      setCopiedLabel(label);
      window.setTimeout(() => setCopiedLabel(""), 1800);
    } catch {
      setCopiedLabel("Copy unavailable");
      window.setTimeout(() => setCopiedLabel(""), 1800);
    }
  };

  const handleExportChanged = () => {
    downloadJsonFile("stroke-content-review-changes.json", {
      exportedAt: new Date().toISOString(),
      source: "local-content-review-overrides",
      items: changedItems.map((item) => {
        const itemKey = contentItemKey(item);
        const sourceItem = sourceItemByKey.get(itemKey);

        return {
          itemKey,
          id: item.id,
          module: item.module,
          sourceCollection: item.sourceCollection,
          sourceReviewStatus: sourceItem?.reviewStatus,
          effectiveReviewStatus: item.reviewStatus,
          item
        };
      })
    });
  };

  return (
    <div className={cn("space-y-6", largeText && "text-lg")}>
      {storageWarning && <p role="status" className="rounded-xl border border-med-amber/30 bg-med-amber/10 p-4 text-sm text-med-amber">{storageWarning}</p>}
      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-med-cyan">Content review dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">Medical content review</h1>
            <p className="mt-3 max-w-4xl text-sm leading-7 text-slate-300">
              This content is for educational simulation only and requires expert/local protocol review before official use.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportChanged}
              disabled={changedItems.length === 0}
              className={cn(
                "focus-ring inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition",
                changedItems.length > 0
                  ? "border-med-amber/30 bg-med-amber/10 text-white hover:border-med-amber/50"
                  : "cursor-not-allowed border-white/10 bg-white/[0.03] text-slate-500"
              )}
            >
              <Download className="size-4 text-med-amber" aria-hidden />
              Export changed JSON
            </button>
            <button
              type="button"
              onClick={() => handleCopy("filtered", filteredItems)}
              className="focus-ring inline-flex items-center gap-2 rounded-xl border border-med-cyan/25 bg-med-cyan/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-med-cyan/45"
            >
              <FileJson className="size-4 text-med-cyan" aria-hidden />
              Copy filtered JSON
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {reviewStatuses.map((status) => (
            <div key={status} className={cn("rounded-xl border px-4 py-3", statusStyles[status])}>
              <p className="text-2xl font-semibold">{countsByStatus[status]}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em]">{status.replace("_", " ")}</p>
            </div>
          ))}
        </div>
      </GlassPanel>

      <GlassPanel className="p-4">
        <div className="grid gap-3 xl:grid-cols-[1fr_220px_220px_auto] xl:items-end">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200">
              <Search className="size-4 text-med-cyan" aria-hidden />
              Search content
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles, findings, cautions, source files..."
              className="focus-ring w-full rounded-xl border border-white/10 bg-med-night px-4 py-3 text-sm text-white placeholder:text-slate-500"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-200">Module</span>
            <select
              value={moduleFilter}
              onChange={(event) => setModuleFilter(event.target.value as ReviewDashboardModule | "all")}
              className="focus-ring w-full rounded-xl border border-white/10 bg-med-night px-4 py-3 text-sm text-white"
            >
              <option value="all">All modules</option>
              {reviewModules.map((module) => (
                <option key={module} value={module}>
                  {module}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-200">Review status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as ReviewDashboardStatus | "all")}
              className="focus-ring w-full rounded-xl border border-white/10 bg-med-night px-4 py-3 text-sm text-white"
            >
              <option value="all">All statuses</option>
              {reviewStatuses.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            {[
              { label: "Comfort", value: comfortableMode, onClick: () => setComfortableMode((value) => !value), icon: SlidersHorizontal },
              { label: "Large text", value: largeText, onClick: () => setLargeText((value) => !value), icon: TextCursorInput },
              { label: "Light", value: lightMode, onClick: () => setLightMode((value) => !value), icon: CheckCircle2 }
            ].map((toggle) => {
              const Icon = toggle.icon;
              return (
                <button
                  key={toggle.label}
                  type="button"
                  onClick={toggle.onClick}
                  aria-pressed={toggle.value}
                  className={cn(
                    "focus-ring inline-flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition",
                    toggle.value
                      ? "border-med-cyan/40 bg-med-cyan/[0.12] text-white"
                      : "border-white/10 bg-white/[0.04] text-slate-300"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {toggle.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
          <p>
            Showing <span className="font-semibold text-white">{filteredItems.length}</span> of{" "}
            <span className="font-semibold text-white">{items.length}</span> normalized records.{" "}
            <span className="font-semibold text-med-amber">{changedItems.length}</span> modified locally.
          </p>
          {copiedLabel && (
            <p className="inline-flex items-center gap-2 rounded-full border border-med-mint/25 bg-med-mint/10 px-3 py-1 text-med-mint">
              <Clipboard className="size-4" aria-hidden />
              {copiedLabel === "Copy unavailable" ? copiedLabel : `Copied ${copiedLabel} JSON`}
            </p>
          )}
        </div>
      </GlassPanel>

      <section className={cn("grid gap-4", comfortableMode ? "mx-auto max-w-5xl" : "xl:grid-cols-2")}>
        {filteredItems.map((item) => {
          const itemKey = contentItemKey(item);
          const sourceItem = sourceItemByKey.get(itemKey) ?? item;
          const expanded = expandedIds.has(itemKey);
          const modifiedLocally = item.reviewStatus !== sourceItem.reviewStatus;
          return (
            <article
              key={itemKey}
              className={cn(
                "rounded-2xl border p-5 shadow-panel transition",
                lightMode
                  ? "border-slate-200 bg-slate-50 text-slate-950"
                  : "border-white/10 bg-white/[0.035] text-slate-100"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full border border-med-cyan/25 bg-med-cyan/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-med-cyan">
                      {item.module}
                    </span>
                    <span className={cn("rounded-full border px-3 py-1 text-xs font-semibold", statusStyles[item.reviewStatus])}>
                      {item.reviewStatus.replace("_", " ")}
                    </span>
                    {modifiedLocally && (
                      <span className="rounded-full border border-med-amber/25 bg-med-amber/10 px-3 py-1 text-xs font-semibold text-med-amber">
                        modified locally
                      </span>
                    )}
                    <span
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-semibold",
                        item.referencesNeeded
                          ? "border-med-amber/25 bg-med-amber/10 text-med-amber"
                          : "border-med-mint/25 bg-med-mint/10 text-med-mint"
                      )}
                    >
                      {item.referencesNeeded ? "references needed" : "reference flag clear"}
                    </span>
                  </div>
                  <h2 className={cn("mt-3 text-xl font-semibold", lightMode ? "text-slate-950" : "text-white")}>
                    {item.titleTh}
                  </h2>
                  <p className={cn("mt-1 text-sm", lightMode ? "text-slate-600" : "text-slate-400")}>{item.titleEn}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor={`status-${itemKey}`}>
                    Review status
                  </label>
                  <select
                    id={`status-${itemKey}`}
                    value={item.reviewStatus}
                    disabled={!overridesLoaded}
                    onChange={(event) =>
                      updateLocalStatus(itemKey, sourceItem.reviewStatus, event.target.value as ReviewDashboardStatus)
                    }
                    className={cn(
                      "focus-ring rounded-xl border px-3 py-2 text-sm font-semibold transition",
                      lightMode
                        ? "border-slate-300 bg-white text-slate-800 hover:border-cyan-600"
                        : "border-white/10 bg-med-night text-slate-200 hover:border-med-cyan/30"
                    )}
                  >
                    {reviewStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item)}
                    className={cn(
                      "focus-ring inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition",
                      lightMode
                        ? "border-slate-300 bg-white text-slate-800 hover:border-cyan-600"
                        : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-med-cyan/30"
                    )}
                  >
                    <Copy className="size-4" aria-hidden />
                    JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleExpanded(itemKey)}
                    aria-expanded={expanded}
                    className={cn(
                      "focus-ring rounded-xl border px-3 py-2 text-sm font-semibold transition",
                      lightMode
                        ? "border-slate-300 bg-white text-slate-800 hover:border-cyan-600"
                        : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-med-cyan/30"
                    )}
                  >
                    {expanded ? "Collapse" : "Expand"}
                  </button>
                </div>
              </div>

              <div className={cn("mt-4 rounded-xl border p-4", lightMode ? "border-slate-200 bg-white" : "border-white/10 bg-med-night/[0.35]")}>
                <p className={cn("text-sm leading-7", lightMode ? "text-slate-800" : "text-slate-300")}>{item.summaryTh}</p>
              </div>

              <div className={cn("mt-4 grid gap-4", expanded ? "lg:grid-cols-2" : "")}>
                <ContentList title="Key findings" values={item.keyFindingsTh.slice(0, expanded ? undefined : 3)} emptyText="No key findings listed." lightMode={lightMode} />
                {expanded && (
                  <>
                    <ContentList title="Nursing concerns" values={item.nursingConcernsTh} emptyText="No nursing concerns listed." lightMode={lightMode} />
                    <ContentList title="Localization pearls" values={item.localizationPearlsTh} emptyText="No localization pearls listed." lightMode={lightMode} />
                    <ContentList title="Caution notes" values={item.cautionNotesTh} emptyText="No caution notes listed." lightMode={lightMode} />
                  </>
                )}
              </div>

              {expanded && (
                <div className={cn("mt-4 grid gap-3 rounded-xl border p-4 text-sm", lightMode ? "border-slate-200 bg-white text-slate-700" : "border-white/10 bg-white/[0.025] text-slate-300")}>
                  <p>
                    <span className="font-semibold">Source:</span> {item.sourceFile}
                    {item.sourceCollection ? ` / ${item.sourceCollection}` : ""}
                  </p>
                  <p>
                    <span className="font-semibold">Published:</span> {item.isPublished ? "yes" : "no"}
                  </p>
                  <p>
                    <span className="font-semibold">Reviewed by:</span> {item.reviewedBy ?? "not recorded"}
                  </p>
                  <p>
                    <span className="font-semibold">Last reviewed:</span> {item.lastReviewedAt ?? "not recorded"}
                  </p>
                  <p>
                    <span className="font-semibold">Reviewer note:</span> {item.reviewerNote || "No reviewer note."}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
