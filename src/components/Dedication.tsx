"use client";
import { useState } from "react";
import { SPECIES } from "@/garden/species";
import { useGarden } from "@/garden/store";
import type { GardenTree } from "@/garden/types";
import { agePhrase, arabicNumber, gregorian, hijri } from "@/lib/text";
import { Back, Check, Forward, Share } from "./icons";
import { Panel } from "./Panel";
import { shareLink } from "./share";

type Props = {
  tree: GardenTree;
  /** Present on real farms, absent in the sample garden. */
  farmPath?: string;
  farmName?: string;
  onRemove?: (tree: GardenTree) => Promise<string | undefined>;
};

export function Dedication({ tree, farmPath, farmName, onRemove }: Props) {
  const trees = useGarden((s) => s.garden.trees);
  const setView = useGarden((s) => s.setView);
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const at = trees.findIndex((t) => t.id === tree.id);
  const go = (step: number) => {
    setAsking(false);
    setCopied(false);
    setView({ kind: "tree", id: trees[(at + step + trees.length) % trees.length].id });
  };
  const size = tree.message.length > 170 ? "text-[1.2rem] leading-[1.75]" : tree.message.length > 80 ? "text-[1.4rem] leading-[1.7]" : "text-[1.75rem] leading-[1.6]";

  return (
    <Panel label={`إهداء من ${tree.sender}`} onClose={() => setView({ kind: "explore" })}>
      <article key={tree.id} className="appear">
        <header className="flex items-center gap-3 pe-11">
          <img src={`/trees/${tree.type}.webp`} alt="" width={72} height={72} className="-my-1 h-[4.5rem] w-[4.5rem] object-contain" />
          <div className="min-w-0">
            <p className="text-sm text-ink-soft">{SPECIES[tree.type].name} من</p>
            <h2 className="font-sign truncate pb-1 text-3xl leading-tight">{tree.sender}</h2>
          </div>
        </header>
        <p className={`font-hand mt-3 whitespace-pre-line break-words text-ink sm:mt-5 ${size}`}>{tree.message}</p>
        <footer className="mt-4 border-t border-line pt-3 text-sm leading-relaxed text-ink-soft sm:mt-6">
          <p><time dateTime={tree.createdAt}>{gregorian(tree.createdAt)}</time>، الموافق {hijri(tree.createdAt)}</p>
          <p>{agePhrase(tree.createdAt)}</p>
        </footer>
      </article>

      <div className="mt-2 flex items-center justify-between">
        <div className={trees.length > 1 ? "flex items-center" : "hidden"}>
          <button className="round -ms-2" onClick={() => go(-1)} aria-label="الإهداء السابق"><Back /></button>
          <span className="min-w-14 text-center text-sm text-ink-soft">{arabicNumber(at + 1)} من {arabicNumber(trees.length)}</span>
          <button className="round" onClick={() => go(1)} aria-label="الإهداء التالي"><Forward /></button>
        </div>
        {farmPath && (
          <button className="btn btn-quiet" onClick={async () => setCopied((await shareLink(`${farmPath}?tree=${tree.id}`, `شجرة ${tree.sender} في ${farmName}`)) === "copied")}>
            {copied ? <Check /> : <Share />}
            <span aria-live="polite">{copied ? "نُسخ الرابط" : "شارك الشجرة"}</span>
          </button>
        )}
      </div>

      {onRemove && (
        <div className="mt-1 border-t border-line pt-2">
          {asking ? (
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-sm">ستختفي هذه الشجرة وإهداؤها من مزرعتك.</span>
              <span className="flex">
                <button className="btn btn-quiet text-clay" disabled={busy} onClick={async () => {
                  setBusy(true);
                  setError(await onRemove(tree));
                  setBusy(false);
                }}>أزلها</button>
                <button className="btn btn-quiet" onClick={() => setAsking(false)}>أبقِها</button>
              </span>
            </div>
          ) : (
            <button className="min-h-11 text-sm text-ink-soft underline decoration-line underline-offset-4" onClick={() => setAsking(true)}>إزالة هذه الشجرة</button>
          )}
          {error && <p role="alert" className="text-sm text-clay">{error}</p>}
        </div>
      )}
    </Panel>
  );
}
