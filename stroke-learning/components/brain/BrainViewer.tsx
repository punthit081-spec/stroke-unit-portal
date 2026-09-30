"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { KeyboardEvent } from "react";
import type { StrokeTerritory, TerritoryId } from "@/types/stroke";
import { cn } from "@/lib/utils";

interface BrainViewerProps {
  territories: StrokeTerritory[];
  selectedId: TerritoryId;
  onSelect: (id: TerritoryId) => void;
  compact?: boolean;
}

const regionShapes: Record<TerritoryId, { d: string }> = {
  "left-mca": {
    d: "M172 178 C116 204 92 255 104 310 C118 374 183 390 245 350 C284 324 306 275 289 232 C273 190 224 156 172 178Z"
  },
  "right-mca": {
    d: "M608 178 C664 204 688 255 676 310 C662 374 597 390 535 350 C496 324 474 275 491 232 C507 190 556 156 608 178Z"
  },
  aca: {
    d: "M315 78 C351 47 430 47 466 78 C501 108 498 166 458 194 C420 219 360 219 322 194 C282 166 279 108 315 78Z"
  },
  pca: {
    d: "M250 348 C303 319 477 319 530 348 C565 367 565 414 527 438 C476 469 304 469 253 438 C215 414 215 367 250 348Z"
  },
  vertebrobasilar: {
    d: "M370 306 C384 272 396 272 410 306 C425 344 428 389 414 431 C405 460 375 460 366 431 C352 389 355 344 370 306Z"
  },
  brainstem: {
    d: "M360 340 C385 327 415 327 440 340 L424 494 C421 521 379 521 376 494Z"
  },
  cerebellum: {
    d: "M247 408 C297 383 358 396 390 431 C422 396 483 383 533 408 C578 431 565 486 515 499 C464 512 417 496 390 464 C363 496 316 512 265 499 C215 486 202 431 247 408Z"
  },
  "internal-capsule": {
    d: "M345 215 C370 195 410 195 435 215 C448 226 448 264 430 286 C412 309 368 309 350 286 C332 264 332 226 345 215Z"
  },
  "basal-ganglia": {
    d: "M287 213 C318 187 363 191 382 223 C397 248 387 286 356 305 C325 324 281 313 265 280 C253 254 262 234 287 213Z M493 213 C462 187 417 191 398 223 C383 248 393 286 424 305 C455 324 499 313 515 280 C527 254 518 234 493 213Z"
  }
};

const calloutPositions: Record<TerritoryId, { x: number; y: number }> = {
  "left-mca": { x: 132, y: 248 },
  "right-mca": { x: 602, y: 248 },
  aca: { x: 364, y: 120 },
  pca: { x: 366, y: 397 },
  vertebrobasilar: { x: 401, y: 348 },
  brainstem: { x: 398, y: 458 },
  cerebellum: { x: 389, y: 453 },
  "internal-capsule": { x: 389, y: 256 },
  "basal-ganglia": { x: 389, y: 225 }
};

export function BrainViewer({ territories, selectedId, onSelect, compact = false }: BrainViewerProps) {
  const shouldReduceMotion = useReducedMotion();
  const selected = territories.find((territory) => territory.id === selectedId) ?? territories[0];

  const handleKeyDown = (event: KeyboardEvent<SVGGElement>, id: TerritoryId) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(id);
    }
  };

  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[1.75rem] border border-med-cyan/20 bg-med-deep/[0.78] shadow-glow",
        compact ? "p-3" : "p-4 sm:p-6"
      )}
      aria-label="Interactive brain vascular territory map"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-med-cyan/70 to-transparent" />
      <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden>
        <div className="absolute inset-x-8 top-0 h-24 border-t border-med-cyan/30" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-med-cyan/10" />
      </div>

      <motion.div
        className="relative mx-auto aspect-[1.5] w-full max-w-3xl"
        animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      >
        <svg viewBox="0 0 780 520" role="img" aria-labelledby="brain-map-title" className="h-full w-full">
          <title id="brain-map-title">Clickable pseudo-3D brain vascular territory map</title>
          <defs>
            <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="0 0 0 0 0.15 0 0 0 0 0.75 0 0 0 0 1 0 0 0 0.7 0"
              />
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="arteryGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="0 0 0 0 1 0 0 0 0 0.35 0 0 0 0 0.32 0 0 0 0.82 0"
              />
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="brainBase" x1="120" y1="80" x2="680" y2="480" gradientUnits="userSpaceOnUse">
              <stop stopColor="#18344e" />
              <stop offset="0.48" stopColor="#10283d" />
              <stop offset="1" stopColor="#071827" />
            </linearGradient>
            <linearGradient id="sulci" x1="0" x2="1">
              <stop stopColor="#7edcff" stopOpacity="0.2" />
              <stop offset="1" stopColor="#ff8a95" stopOpacity="0.1" />
            </linearGradient>
          </defs>

          <path
            d="M392 37 C268 38 159 103 111 207 C55 326 143 458 284 473 C329 478 365 467 390 448 C416 467 452 478 497 473 C638 458 725 326 669 207 C621 103 516 38 392 37Z"
            fill="url(#brainBase)"
            stroke="rgba(126,220,255,0.22)"
            strokeWidth="2"
          />
          <path
            d="M390 62 C378 119 376 170 390 220 C402 263 402 325 390 390"
            fill="none"
            stroke="rgba(126,220,255,0.22)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[
            "M165 210 C219 179 280 182 323 226",
            "M157 292 C225 267 280 280 326 325",
            "M612 210 C558 179 497 182 454 226",
            "M621 292 C553 267 498 280 452 325",
            "M298 115 C335 137 365 137 390 112 C416 137 446 137 483 115",
            "M246 388 C308 358 472 358 534 388"
          ].map((line) => (
            <path
              key={line}
              d={line}
              fill="none"
              stroke="url(#sulci)"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.72"
            />
          ))}

          {territories.map((territory) => {
            const shape = regionShapes[territory.id];
            const isSelected = territory.id === selectedId;
            const callout = calloutPositions[territory.id];

            return (
              <g
                key={territory.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${territory.titleEnglish}`}
                onClick={() => onSelect(territory.id)}
                onKeyDown={(event) => handleKeyDown(event, territory.id)}
                className="cursor-pointer outline-none focus-visible:[&>path]:stroke-white"
              >
                <motion.path
                  d={shape.d}
                  fill={territory.color}
                  fillOpacity={isSelected ? 0.54 : 0.17}
                  stroke={isSelected ? territory.accentColor : "rgba(232,246,255,0.24)"}
                  strokeWidth={isSelected ? 3 : 1.4}
                  filter={isSelected ? "url(#cyanGlow)" : undefined}
                  whileHover={{ fillOpacity: 0.48 }}
                  transition={{ duration: 0.2 }}
                />
                {isSelected && (
                  <motion.circle
                    cx={callout.x}
                    cy={callout.y}
                    r="15"
                    fill="none"
                    stroke={territory.accentColor}
                    strokeWidth="3"
                    initial={{ opacity: 0.4, scale: 0.8 }}
                    animate={shouldReduceMotion ? { opacity: 0.75, scale: 1 } : { opacity: [0.25, 0.95, 0.25], scale: [0.8, 1.45, 0.8] }}
                    transition={{ duration: 2.2, repeat: Infinity }}
                  />
                )}
              </g>
            );
          })}

          <path
            d="M390 94 C406 155 405 226 390 288 C377 345 378 398 390 454"
            fill="none"
            stroke="#ff6b5f"
            strokeWidth="5"
            strokeLinecap="round"
            filter="url(#arteryGlow)"
            opacity="0.8"
          />
          <path
            d="M390 202 C330 197 282 205 239 239 M390 202 C450 197 498 205 541 239 M390 344 C341 358 300 381 259 416 M390 344 C439 358 480 381 521 416"
            fill="none"
            stroke="#ff8a95"
            strokeWidth="3"
            strokeLinecap="round"
            filter="url(#arteryGlow)"
            opacity="0.78"
          />
        </svg>
      </motion.div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-med-cyan">Selected territory</p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            {selected.titleThai} <span className="text-sm text-slate-300">({selected.shortLabel})</span>
          </h2>
        </div>
        <div className="rounded-full border border-med-artery/25 bg-med-artery/10 px-3 py-1 text-xs font-semibold text-rose-100">
          Educational localization map
        </div>
      </div>
    </section>
  );
}
