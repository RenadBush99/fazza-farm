"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="page grid min-h-dvh place-content-center justify-items-center text-center">
      <h1 className="display text-5xl">لم تُفتح الصفحة</h1>
      <p className="mt-3 text-lg text-ink-soft">أعد المحاولة، أو افتح متجر الجمعية مباشرة.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className="btn btn-main" onClick={reset}>أعد المحاولة</button>
        <a className="btn btn-line" href="https://store.fazzah.org.sa/products" target="_blank" rel="noopener">متجر الجمعية</a>
      </div>
    </main>
  );
}
