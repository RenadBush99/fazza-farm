import { Farm } from "@/components/Farm";
import { Gift, NewTab, Out } from "@/components/icons";
import { ALL_OPPORTUNITIES, STORE, generalGiving } from "@/content/opportunities";

const away = { target: "_blank", rel: "noopener" } as const;

const steps = [
  ["اختر الفرصة هنا", "تجوّل في المزرعة واقرأ ما تصنعه كل فرصة، حتى تجد ما يشبه نيّتك."],
  ["أتمّ العطاء في متجر الجمعية", "تنتقل إلى صفحة الفرصة في المتجر، وتختار المبلغ، وتدفع هناك."],
  ["وإن كان هدية", "افتح القسم في المتجر واضغط علامة الهدية على بطاقة الفرصة، ثم اكتب اسمك واسم من تهديه ورقم جواله ورسالتك."],
];

export default function Home() {
  return (
    <>
      <a href="#opportunities" className="btn btn-main sr-only z-50 focus:not-sr-only focus:fixed focus:start-4 focus:top-4">انتقل إلى الفرص</a>
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="page flex items-center justify-between py-4 lg:py-6">
          <a href="/" className="display flex items-center gap-2 text-[1.7rem] lg:text-3xl"><img src="/art/mark.svg" alt="" width={36} height={36} />مزرعة فزعة</a>
          <a href={STORE} {...away} className="quiet">متجر الجمعية<Out /><NewTab /></a>
        </div>
      </header>
      <main>
        <Farm />
        <section aria-labelledby="how-title" className="bg-sand py-16 sm:py-24">
          <div className="page">
            <h2 id="how-title" className="display text-[clamp(2.3rem,5.5vw,3.6rem)]">كيف يصل عطاؤك</h2>
            <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
              {steps.map(([title, text], i) => (
                <li key={title} className="flex gap-4 md:block">
                  <span className="display block w-9 shrink-0 text-5xl leading-none text-pomegranate md:mb-3" aria-hidden>{["١", "٢", "٣"][i]}</span>
                  <div>
                    <h3 className="text-xl font-semibold">{title}</h3>
                    <p className="mt-1.5 leading-relaxed text-ink-soft">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <a href={ALL_OPPORTUNITIES} {...away} className="btn btn-line mt-9"><Gift />أهدِ من جميع الفرص<NewTab /></a>
          </div>
        </section>
        <section aria-labelledby="last-title" className="grove">
          <img src="/art/grove.webp" alt="" width={2000} height={900} loading="lazy" />
          <div className="page relative text-center">
            <h2 id="last-title" className="display text-[clamp(2.5rem,6.5vw,4.4rem)]">لم تستقر على فرصة؟</h2>
            <p className="mx-auto mt-3 max-w-[31rem] text-lg leading-relaxed">التبرع العام توجّهه الجمعية إلى برامجها الأكثر احتياجًا.</p>
            <a href={generalGiving.url} {...away} className="btn btn-main mt-6">تبرّع تبرعًا عامًا<Out /><NewTab /></a>
          </div>
        </section>
      </main>
      <footer className="bg-ink py-10 text-cream">
        <div className="page flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-[36rem]">
            <p className="display text-3xl">مزرعة فزعة</p>
            <p className="mt-2 leading-relaxed text-cream/85">هذا الموقع يعرّف بالفرص فقط، ولا يستقبل مالًا ولا بيانات. التبرع والإهداء يتمّان في متجر جمعية التطوع الأهلية (فزعة) بالمدينة المنورة.</p>
          </div>
          <nav aria-label="روابط الجمعية" className="flex flex-wrap gap-x-6">
            {[["المتجر", STORE], ["جميع الفرص", ALL_OPPORTUNITIES], ["موقع الجمعية", "https://www.fazzah.org/"]].map(([name, url]) => <a key={url} href={url} {...away} className="flex min-h-11 items-center underline decoration-cream/40 underline-offset-8 hover:decoration-cream">{name}<NewTab /></a>)}
          </nav>
        </div>
      </footer>
    </>
  );
}
