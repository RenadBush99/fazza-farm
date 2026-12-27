"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { orchards, type Opportunity, type Orchard } from "@/content/opportunities";
import { Gift, NewTab, Out } from "./icons";

const away = { target: "_blank", rel: "noopener" } as const;

/** The hero tree and the opportunities it points to share one state: which orchard is open */
export function Farm() {
  const [open, setOpen] = useState<string | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);

  // A fruit was picked: every orchard is open again by now, so its card can be reached
  useEffect(() => {
    if (!found) return;
    const card = document.getElementById(found);
    card?.scrollIntoView({ block: "center" });
    card?.querySelector("a")?.focus({ preventScroll: true });
    const rest = setTimeout(() => setFound(null), 2600);
    return () => clearTimeout(rest);
  }, [found]);

  const choose = (id: string | null) => {
    setOpen(id);
    const top = list.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <Hero onPick={(id) => { setOpen(null); setFound(id); }} />
      <section id="opportunities" aria-labelledby="opportunities-title" className="pt-16 sm:pt-24">
        <div className="page">
          <h2 id="opportunities-title" className="display text-[clamp(2.6rem,7vw,4.5rem)]">فرص العطاء</h2>
          <p className="mt-3 max-w-[38rem] text-lg text-ink-soft">كل بطاقة تفتح صفحة الفرصة نفسها في متجر جمعية فزعة، وهناك تختار المبلغ وتُتم تبرعك.</p>
        </div>
        <div ref={list} className="scroll-mt-2 pt-6">
          <div className="filters">
            <div role="group" aria-label="تصنيف الفرص" className="page flex gap-2 overflow-x-auto py-3">
              <button className="chip" aria-pressed={open === null} onClick={() => choose(null)}>الكل</button>
              {orchards.map((o) => (
                <button key={o.id} className="chip" aria-pressed={open === o.id} onClick={() => choose(o.id)}>
                  <img src={`/art/fruit-${o.fruit}.webp`} alt="" width={24} height={30} className="-my-1 h-[1.9rem] w-6" />
                  {o.short}
                </button>
              ))}
            </div>
          </div>
          <div className="page space-y-16 pt-8 pb-20 sm:space-y-24 sm:pt-12 sm:pb-28">
            {orchards.filter((o) => !open || o.id === open).map((o) => <Bed key={o.id} orchard={o} found={found} />)}
          </div>
        </div>
      </section>
    </>
  );
}

function Hero({ onPick }: { onPick: (id: string) => void }) {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <picture>
        <source media="(min-width: 64rem)" srcSet="/art/valley-wide.webp" width={2000} height={1180} />
        <img src="/art/valley-tall.webp" alt="" width={1000} height={1500} fetchPriority="high" className="absolute inset-0 size-full object-cover object-bottom" />
      </picture>
      <div className="page relative flex flex-1 flex-col lg:block">
        <div className="hero-words">
          <h1 id="hero-title" className="display text-[clamp(3.1rem,13.5vw,4.4rem)] lg:text-[clamp(3.8rem,min(6.6vw,11.5svh),6.6rem)]">ازرع أثرًا،<br />وأهدِه لمن تحب</h1>
          <p className="mx-auto mt-4 max-w-[27rem] text-lg leading-relaxed lg:mx-0 lg:text-xl lg:leading-relaxed">كل ثمرة على هذه الشجرة فرصة عطاء من جمعية فزعة. اقطف واحدة، ثم أكمل تبرعك أو إهداءك في متجر الجمعية.</p>
          <a href="#opportunities" className="btn btn-main mt-6">تصفّح الفرص</a>
        </div>
        <div className="tree">
          <Image src="/art/tree.webp" alt="" width={1300} height={1240} priority unoptimized className="size-full" />
          <ul>
            {orchards.flatMap((o) => o.items.map((item, i) => (
              <li key={item.id} style={{ left: `${item.at[0] * 100}%`, top: `${item.at[1] * 100}%`, "--sway": `${-(i * 1.3 + item.at[0] * 4)}s` } as React.CSSProperties}>
                <button className="fruit" onClick={() => onPick(item.id)}>
                  <img src={`/art/fruit-${o.fruit}.webp`} alt="" width={240} height={300} />
                  <span className="fruit-name">{item.title}</span>
                </button>
              </li>
            )))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Bed({ orchard: o, found }: { orchard: Orchard; found: string | null }) {
  const wide = o.items.length === 4;
  return (
    <section aria-labelledby={`${o.id}-title`} className={`bed bed-${o.fruit}`}>
      <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-y-10">
        <header className={`sm:col-span-2 ${wide ? "lg:col-span-4 lg:flex lg:items-end lg:justify-between lg:gap-10" : "lg:col-span-1 lg:flex lg:flex-col lg:justify-center lg:pe-4"}`}>
          <div>
            <img src={`/art/fruit-${o.fruit}.webp`} alt="" width={56} height={70} loading="lazy" className="mb-1 h-[4.4rem] w-14" />
            <h3 id={`${o.id}-title`} className="display text-[clamp(2rem,4.4vw,2.9rem)]">{o.title.replace(" ﷺ", "")}{o.title.includes("ﷺ") && <span className="font-sans text-[.72em] font-normal"> ﷺ</span>}</h3>
            <p className="mt-2 max-w-[30rem] text-ink-soft">{o.about}</p>
          </div>
          <a href={o.url} {...away} className="quiet mt-3 lg:shrink-0"><Gift />أهدِ من هذا القسم<NewTab /></a>
        </header>
        {o.items.map((item) => <Card key={item.id} item={item} found={found === item.id} />)}
      </div>
    </section>
  );
}

function Card({ item, found }: { item: Opportunity; found: boolean }) {
  return (
    <article id={item.id} className="card" data-found={found || undefined}>
      <div className="arch"><div><Image src={`/art/card-${item.art}.webp`} alt={item.alt} width={800} height={880} sizes="(min-width: 64rem) 290px, (min-width: 40rem) 46vw, 40vw" /></div></div>
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <h4 className="text-[1.16rem] leading-snug font-semibold sm:text-xl sm:leading-snug">{item.title}</h4>
        <p className="mt-1.5 mb-3 text-[.95rem] leading-relaxed text-ink-soft sm:text-base sm:leading-relaxed">{item.about}</p>
        <a href={item.url} {...away} className="card-link mt-auto" aria-label={`تبرّع في المتجر: ${item.title} (يفتح في تبويب جديد)`}>تبرّع في المتجر<Out /></a>
      </div>
    </article>
  );
}
