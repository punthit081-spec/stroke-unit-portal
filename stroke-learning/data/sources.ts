export interface Source { label: string; href: string; note?: string }
export const sources = {
  ais2026: { label: "AHA/ASA 2026 Guideline for the Early Management of Acute Ischemic Stroke", href: "https://www.ahajournals.org/doi/10.1161/STR.0000000000000513" },
  aisSummary: { label: "สรุปคำแนะนำ AHA/ASA 2026 (IM Rec Deck)", href: "https://cfu288.github.io/im-rec-deck/neurology/acute-ischemic-stroke/2026-aha-asa/" },
  rehab2026: { label: "AHA/ASA 2026 Guideline for Adult Stroke Rehabilitation and Recovery", href: "https://www.ahajournals.org/doi/10.1161/STR.0000000000000536" },
  nurse: { label: "TNK vs tPA: What Stroke Nurses Do Differently (nurse.icu, 2026)", href: "https://nurse.icu/articles/tnk-vs-tpa-stroke-nurses-2026" },
  nihss: { label: "NIH Stroke Scale ฉบับทางการ (NINDS)", href: "https://www.ninds.nih.gov/sites/default/files/documents/NIH-Stroke-Scale_updatedFeb2024_508.pdf" },
  mobility: { label: "Early Mobility and Nursing-Driven Strategies for the Acute Stroke Population (AHA Mission: Lifeline Stroke, 2026)", href: "https://www.heart.org/en/-/media/Files/Affiliates/Regional-Pages/South-Dakota/2026/Early-Mobility-and-Nursing-Driven-Strategies-for-the-Acute-Stroke-Population.pdf?sc_lang=en" }
} satisfies Record<string, Source>;
