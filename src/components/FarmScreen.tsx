"use client";
import { useEffect, useRef, useState } from "react";
import { removeTreeAction } from "@/app/actions";
import { useGarden } from "@/garden/store";
import type { GardenTree } from "@/garden/types";
import { Dedication } from "./Dedication";
import { GiftFlow } from "./GiftFlow";
import { Hint } from "./Hint";
import { AccountLink } from "./HomeScreen";
import { Register, Share, Sprout } from "./icons";
import { RegisterBook } from "./RegisterBook";
import { SharePanel } from "./SharePanel";
import { Sprig } from "./Sprig";
import { useStage } from "./Stage";
import Link from "next/link";

export type FarmView = { id: string; username: string; ownerName: string; name: string; createdAt: string; trees: GardenTree[] };

type Props = { farm: FarmView; isOwner: boolean; mine: string | null; localOnly: boolean; openTree?: string; isNew: boolean };

export function FarmScreen({ farm, isOwner, mine, localOnly, openTree, isNew }: Props) {
  const [name, setName] = useState(farm.name);
  const [panel, setPanel] = useState<"gift" | "share" | "book" | null>(isNew && isOwner ? "share" : null);
  useStage({ key: farm.id, title: name, trees: farm.trees }, () =>
    openTree && farm.trees.some((t) => t.id === openTree) ? { kind: "tree", id: openTree } : { kind: "explore" },
  );
  const view = useGarden((s) => s.view);
  const setView = useGarden((s) => s.setView);
  const shownKey = useGarden((s) => s.garden.key);
  const trees = useGarden((s) => s.garden.trees);
  const path = `/f/${farm.username}`;
  const count = shownKey === farm.id ? trees.length : farm.trees.length;

  // Drop one-time parameters so a refresh or a copied address stays clean
  useEffect(() => {
    if (window.location.search.includes("new=") || window.location.search.includes("tree=")) window.history.replaceState(null, "", path);
  }, [path]);

  // Coming back to the tab brings in trees planted by others meanwhile
  const busy = useRef(false);
  useEffect(() => {
    busy.current = panel === "gift";
  }, [panel]);
  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== "visible" || busy.current) return;
      const res = await fetch(`/api/farms/${farm.username}/trees`).catch(() => null);
      if (!res?.ok || busy.current) return;
      const fresh = ((await res.json()) as { trees: GardenTree[] }).trees;
      const s = useGarden.getState();
      if (s.garden.key === farm.id && fresh.map((t) => t.id).join() !== s.garden.trees.map((t) => t.id).join()) s.setGarden({ ...s.garden, trees: fresh });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [farm.id, farm.username]);

  const rename = (next: string) => {
    setName(next);
    const s = useGarden.getState();
    s.setGarden({ ...s.garden, title: next });
  };

  const focused = view.kind === "tree" ? trees.find((t) => t.id === view.id) : undefined;
  const calm = !focused && !panel;

  return (
    <main className="pointer-events-none fixed inset-0">
      {view.kind !== "planting" && (
        <header className="absolute inset-x-3 top-[max(.75rem,env(safe-area-inset-top))] flex items-start justify-between gap-2 sm:inset-x-8 sm:top-7">
          <div className="paper appear min-w-0 rounded-leaf px-4 pt-2 pb-2.5 sm:px-5">
            <h1 className="font-sign truncate text-[1.65rem] leading-tight sm:text-4xl">{name}</h1>
            <Sprig count={count} />
          </div>
          {isOwner ? (
            <Link href="/" className="btn btn-quiet btn-paper pointer-events-auto">الرئيسية</Link>
          ) : (
            <AccountLink mine={mine} />
          )}
        </header>
      )}

      {focused && !panel && (
        <Dedication
          tree={focused} farmPath={path} farmName={name}
          onRemove={isOwner ? async (tree) => {
            const { error } = await removeTreeAction(tree.id, farm.username);
            if (!error) {
              setView({ kind: "explore" });
              useGarden.getState().removeTree(tree.id);
            }
            return error;
          } : undefined}
        />
      )}
      {panel === "book" && <RegisterBook onClose={() => setPanel(null)} />}
      {panel === "share" && <SharePanel farm={farm} name={name} isOwner={isOwner} welcome={isNew} onRename={rename} onClose={() => setPanel(null)} />}
      {panel === "gift" && <GiftFlow username={farm.username} farmName={name} ownerName={farm.ownerName} hasOwnFarm={!!mine} localOnly={localOnly} onClose={() => setPanel(null)} />}

      {calm && (
        <>
          <nav className="rise absolute inset-x-3 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
            <Hint>{count ? undefined : isOwner ? "مزرعتك جاهزة. أرسل رابطها لأحبابك ليزرعوا أول شجرة" : `كن أول من يزرع شجرة في ${name}`}</Hint>
            <div className="flex justify-center gap-2">
              {isOwner ? (
                <button className="btn btn-leaf pointer-events-auto" onClick={() => setPanel("share")}><Share />شارك مزرعتك</button>
              ) : (
                <button className="btn btn-leaf pointer-events-auto" onClick={() => setPanel("gift")}><Sprout />أهدِ شجرة</button>
              )}
              <button className="btn btn-paper pointer-events-auto !px-4" onClick={() => setPanel("book")}><Register />الإهداءات</button>
              {isOwner ? (
                <button className="btn btn-paper pointer-events-auto !px-4" onClick={() => setPanel("gift")} aria-label="ازرع شجرة"><Sprout /></button>
              ) : (
                <button className="btn btn-paper pointer-events-auto !px-4" onClick={() => setPanel("share")} aria-label="شارك المزرعة"><Share /></button>
              )}
            </div>
            {localOnly && <p className="rounded-leaf bg-ink/70 px-3 py-1 text-xs text-paper">نسخة تطوير محلية: البيانات محفوظة على هذا الجهاز فقط</p>}
          </nav>
        </>
      )}
    </main>
  );
}
