"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="fixed inset-0 grid place-items-center p-5">
      <div className="paper max-w-sm rounded-leaf-lg p-8 text-center">
        <h1 className="font-sign text-4xl">تعثّرنا قليلًا</h1>
        <p className="mt-3 leading-relaxed text-ink-soft">لم نستطع فتح المزرعة الآن. الأشجار بخير، أعد المحاولة بعد لحظات.</p>
        <button className="btn btn-leaf mt-6" onClick={reset}>أعد المحاولة</button>
      </div>
    </main>
  );
}
