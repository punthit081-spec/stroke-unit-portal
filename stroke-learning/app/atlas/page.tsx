import dynamic from "next/dynamic";
import Link from "next/link";

const SpecialistAtlas3D = dynamic(() => import("@/components/brain/SpecialistAtlas3D"));

export default function SpecialistAtlasPage() {
  return <div className="space-y-5">
    <header className="max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ui-brand">Stroke Unit · Advanced neuroanatomy</p>
      <h1 className="mt-2 text-3xl font-semibold text-ui-heading">Specialist Stroke Atlas V2</h1>
      <p className="mt-3 text-sm leading-7 text-ui-text">
        สำรวจกายวิภาค 3 มิติจาก Allen Human Reference Atlas 2020 / Human Reference Atlas
        โดยมีชื่อโครงสร้างและ ontology ต้นทาง รองรับการค้นหา ซ่อนชั้น เลือกซีกสมอง และการตัดภาพเชิงเรขาคณิต
      </p>
      <p className="mt-2 text-xs leading-6 text-ui-subtle">Research Preview · ยังไม่ผ่านการรับรองทางคลินิก · ไม่ใช่ภาพหลอดเลือดจาก CTA/MRA</p>
      <Link className="focus-ring mt-3 inline-block text-sm text-ui-brand underline" href="/territories">
        กลับไปเรียน Vascular Territory และการวางตำแหน่งโรคหลอดเลือดสมอง
      </Link>
    </header>
    <SpecialistAtlas3D />
  </div>;
}
