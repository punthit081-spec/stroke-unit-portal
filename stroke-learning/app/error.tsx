"use client";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div role="alert" className="max-w-xl">
    <h1 className="text-2xl font-semibold">เปิดหน้านี้ไม่ได้</h1>
    <p className="mt-3 leading-7 text-ui-text">ลองเปิดอีกครั้ง ถ้ายังไม่ได้ ให้รีเฟรชหน้าเว็บ</p>
    <button type="button" onClick={reset} className="focus-ring mt-5 min-h-11 bg-ui-brand px-6 font-medium text-white hover:bg-ui-brandHover">ลองอีกครั้ง</button>
  </div>;
}
