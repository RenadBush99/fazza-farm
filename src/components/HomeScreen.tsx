"use client";
import Link from "next/link";
import { useState } from "react";
import { useGarden } from "@/garden/store";
import type { GardenInfo } from "@/garden/types";
import { Dedication } from "./Dedication";
import { Hint } from "./Hint";
import { Back, Person, Register, Sprout } from "./icons";
import { RegisterBook } from "./RegisterBook";
import { useStage } from "./Stage";

export function AccountLink({ mine }: { mine: string | null }) {
  return (
    <Link href={mine === null ? "/login" : mine ? `/f/${mine}` : "/create"} className="btn btn-quiet btn-paper pointer-events-auto">
      <Person />
      {mine === null ? "دخول" : "مزرعتي"}
    </Link>
  );
}

export function HomeScreen({ garden, mine }: { garden: GardenInfo; mine: string | null }) {
  useStage(garden, () => ({ kind: "landing" }));
  const view = useGarden((s) => s.view);
  const setView = useGarden((s) => s.setView);
  const trees = useGarden((s) => s.garden.trees);
  const [book, setBook] = useState(false);
  const own = mine ? `/f/${mine}` : "/create";

  if (view.kind === "landing")
    return (
      <main className="pointer-events-none fixed inset-0 flex flex-col items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <div className="flex w-full justify-end"><AccountLink mine={mine} /></div>
        <div className="rise -mt-6 flex-1 pt-[min(3dvh,2rem)] text-center sm:-mt-10 sm:pt-0">
          <h1 className="font-sign text-[clamp(4.1rem,19vw,5.6rem)] leading-[1.15] text-ink sm:text-[clamp(5rem,min(10vw,17dvh),9.5rem)]">مزرعة فزعة</h1>
          <p className="mt-1 text-[1.2rem] font-medium text-ink sm:text-2xl">ازرع أثرًا.. واترك هدية تنمو.</p>
        </div>
        <nav className="rise flex w-full max-w-md flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row" style={{ animationDelay: ".25s" }}>
          <button className="btn btn-leaf pointer-events-auto sm:min-w-52" onClick={() => setView({ kind: "explore" })}>اكتشف المزرعة</button>
          <Link href={own} className="btn btn-paper pointer-events-auto sm:min-w-52">{mine ? "ادخل مزرعتك" : "أنشئ مزرعتك"}</Link>
        </nav>
      </main>
    );

  const focused = view.kind === "tree" ? trees.find((t) => t.id === view.id) : undefined;
  return (
    <main className="pointer-events-none fixed inset-0">
      <div className="absolute inset-x-4 top-[max(1rem,env(safe-area-inset-top))] flex items-start justify-between gap-3 sm:inset-x-8 sm:top-7">
        <button className="paper appear pointer-events-auto flex items-center gap-3 rounded-leaf px-4 py-2 text-start" onClick={() => { setBook(false); setView({ kind: "landing" }); }}>
          <Back />
          <span>
            <span className="font-sign block text-2xl leading-tight">مزرعة فزعة</span>
            <span className="block text-xs text-ink-soft">مزرعة نموذجية بإهداءات تجريبية</span>
          </span>
        </button>
        <AccountLink mine={mine} />
      </div>
      {focused && !book && <Dedication tree={focused} />}
      {book && <RegisterBook onClose={() => setBook(false)} />}
      {!focused && !book && (
        <>
          <nav className="rise absolute inset-x-4 bottom-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-wrap justify-center gap-2.5">
            <Hint />
            <Link href={own} className="btn btn-leaf pointer-events-auto"><Sprout />{mine ? "ادخل مزرعتك" : "أنشئ مزرعتك"}</Link>
            <button className="btn btn-paper pointer-events-auto !px-5" onClick={() => setBook(true)}><Register />الإهداءات</button>
          </nav>
        </>
      )}
    </main>
  );
}
