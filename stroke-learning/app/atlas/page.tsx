import dynamic from "next/dynamic";
import Link from "next/link";

const SpecialistAtlas3D = dynamic(() => import("@/components/brain/SpecialistAtlas3D"));

export default function SpecialistAtlasPage() {
  return <div className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ui-border pb-4">
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ui-brand">Stroke Unit · Neuroanatomy Lab</p>
        <h1 className="mt-1 text-2xl font-semibold text-ui-heading sm:text-3xl">Specialist Stroke Atlas V2</h1>
        <p className="mt-2 text-sm leading-6 text-ui-text">สำรวจโครงสร้างสมองตามบทเรียน เลือกซีก ดู Deep Anatomy และทบทวนความสัมพันธ์เชิงคลินิกพร้อมแหล่งอ้างอิง</p>
      </div>
      <Link className="focus-ring inline-flex min-h-10 items-center rounded-lg border border-ui-border px-3 py-2 text-xs text-ui-brand hover:bg-ui-muted" href="/territories">
        กลับ Vascular Territory
      </Link>
    </header>
    <SpecialistAtlas3D />
  </div>;
}
