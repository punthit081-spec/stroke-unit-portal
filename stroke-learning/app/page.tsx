import { LearningPath } from "@/components/learning/LearningPath";

export default function HomePage() {
  return <div className="space-y-6">
    <header className="max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-med-cyan">Stroke Unit Learning</p>
      <h1 className="mt-2 text-3xl font-semibold text-white">เรียนรู้ Stroke Unit ทีละขั้น</h1>
      <p className="mt-3 text-base leading-7 text-slate-300">เริ่มจากสมองและหลอดเลือด แล้วเชื่อมต่อสู่การประเมิน การพยาบาล และการฝึกคิดผ่านกรณีศึกษา</p>
    </header>
    <LearningPath />
    <p className="max-w-4xl border-l-2 border-med-amber/40 pl-4 text-sm leading-7 text-slate-400">สื่อเพื่อการเรียนรู้ ไม่ใช่คำแนะนำสำหรับผู้ป่วยเฉพาะราย การดูแลจริงต้องอ้างอิงทีมรักษาและแนวปฏิบัติของโรงพยาบาล</p>
  </div>;
}
