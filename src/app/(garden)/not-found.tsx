import Link from "next/link";
import { Reset } from "@/components/Stage";
import { showcaseGarden } from "@/garden/showcase";

export default function NotFound() {
  return (
    <main className="pointer-events-none fixed inset-0 grid place-items-center p-5">
      <Reset garden={showcaseGarden()} />
      <div className="paper rise pointer-events-auto max-w-sm rounded-leaf-lg p-8 text-center">
        <h1 className="font-sign text-4xl">لا مزرعة هنا</h1>
        <p className="mt-3 leading-relaxed text-ink-soft">ربما كُتب الرابط ناقصًا. اطلب من صاحب المزرعة إرساله إليك من جديد.</p>
        <Link href="/" className="btn btn-leaf mt-6">اكتشف المزرعة</Link>
      </div>
    </main>
  );
}
