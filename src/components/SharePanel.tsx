"use client";
import { useState } from "react";
import { renameFarmAction, signOutAction } from "@/app/actions";
import { LIMITS } from "@/lib/text";
import type { FarmView } from "./FarmScreen";
import { Check, Pen, Share, WhatsApp } from "./icons";
import { Panel } from "./Panel";
import { copy } from "./share";

type Props = { farm: FarmView; name: string; isOwner: boolean; welcome: boolean; onRename: (name: string) => void; onClose: () => void };

export function SharePanel({ farm, name, isOwner, welcome, onRename, onClose }: Props) {
  const url = typeof window === "undefined" ? `/f/${farm.username}` : `${window.location.origin}/f/${farm.username}`;
  const [copied, setCopied] = useState<boolean | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const invite = isOwner ? `هذه مزرعتي، ازرع لي فيها شجرة تحمل اسمك\n${url}` : `تعال نزرع شجرة في ${name}\n${url}`;

  return (
    <Panel label="مشاركة المزرعة" onClose={onClose}>
      <h2 className="font-sign pe-10 text-3xl leading-snug">{welcome && isOwner ? "مزرعتك جاهزة" : isOwner ? "شارك مزرعتك" : `شارك ${name}`}</h2>
      <p className="mt-1 leading-relaxed text-ink-soft">
        {isOwner ? "كل من يفتح هذا الرابط يستطيع أن يزرع لك شجرة، دون حساب." : "أرسل الرابط لمن يحب أن يهدي شجرة أيضًا."}
      </p>
      <p dir="ltr" className="mt-4 overflow-x-auto rounded-leaf bg-paper-deep px-4 py-3 text-center text-[.95rem] font-medium whitespace-nowrap select-all">{url.replace(/^https?:\/\//, "")}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn btn-leaf !px-3" onClick={async () => setCopied(await copy(url))}>
          {copied ? <Check /> : <Share />}<span aria-live="polite">{copied ? "نُسخ الرابط" : "انسخ الرابط"}</span>
        </button>
        <a className="btn !px-3 bg-paper-deep hover:bg-[#e6d8b5]" href={`https://wa.me/?text=${encodeURIComponent(invite)}`} target="_blank" rel="noreferrer"><WhatsApp />واتساب</a>
      </div>
      {copied === false && <p role="alert" className="mt-2 text-sm text-clay">تعذّر النسخ. اضغط على الرابط مطوّلًا لنسخه.</p>}

      {isOwner && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-1 border-t border-line pt-2">
          {editing ? (
            <form className="flex w-full items-end gap-2" onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              const result = await renameFarmAction(farm.id, farm.username, draft);
              setSaving(false);
              setError(result.error);
              if (result.name) {
                onRename(result.name);
                setEditing(false);
              }
            }}>
              <label className="flex-1 text-sm text-ink-soft">اسم المزرعة على اللوحة
                <input className="field" value={draft} maxLength={LIMITS.nameMax} onChange={(e) => setDraft(e.target.value)} autoFocus />
              </label>
              <button className="btn btn-leaf !min-h-11 !px-5" disabled={saving}>احفظ</button>
            </form>
          ) : (
            <button className="btn btn-quiet -ms-3" onClick={() => setEditing(true)}><Pen />غيّر اسم المزرعة</button>
          )}
          {!editing && <form action={signOutAction}><button className="btn btn-quiet -me-3 text-ink-soft">خروج</button></form>}
          {error && <p role="alert" className="w-full text-sm text-clay">{error}</p>}
        </div>
      )}
    </Panel>
  );
}
