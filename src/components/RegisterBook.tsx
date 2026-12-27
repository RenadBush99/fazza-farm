"use client";
import { SPECIES } from "@/garden/species";
import { useGarden } from "@/garden/store";
import { gregorian, treesPhrase } from "@/lib/text";
import { Panel } from "./Panel";

/** Every gift as a readable list: the quick way in, and the accessible one. */
export function RegisterBook({ onClose }: { onClose: () => void }) {
  const trees = useGarden((s) => s.garden.trees);
  const setView = useGarden((s) => s.setView);
  return (
    <Panel label="سجل الإهداءات" onClose={onClose} tall>
      <h2 className="font-sign text-3xl">سجل الإهداءات</h2>
      <p className="mt-1 text-ink-soft">{trees.length ? `${treesPhrase(trees.length)}، ولكل واحدة حكاية` : "لم تُزرع هنا شجرة بعد. كن أول من يهدي."}</p>
      <ul className="mt-4 divide-y divide-line">
        {[...trees].reverse().map((t) => (
          <li key={t.id}>
            <button className="flex w-full items-center gap-3 py-2.5 text-start hover:bg-paper-deep/60" onClick={() => { onClose(); setView({ kind: "tree", id: t.id }); }}>
              <img src={`/trees/${t.type}.webp`} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 object-contain" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{t.sender}</span>
                <span className="font-hand block truncate text-ink-soft">{t.message}</span>
              </span>
              <span className="text-end text-xs leading-relaxed text-ink-soft">{SPECIES[t.type].name}<br />{gregorian(t.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
