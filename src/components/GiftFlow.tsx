"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { chooseSpot, type Spot } from "@/garden/plan";
import { SPECIES, TREE_TYPES, type TreeType } from "@/garden/species";
import { useGarden } from "@/garden/store";
import type { GardenTree } from "@/garden/types";
import { arabicNumber, LIMITS } from "@/lib/text";
import { Back, Check, Share } from "./icons";
import { Panel } from "./Panel";
import { shareLink } from "./share";

type Step = "choose" | "write" | "planting" | "done";
type Props = { username: string; farmName: string; ownerName: string; hasOwnFarm: boolean; localOnly: boolean; onClose: () => void };

/** Matches the choreography in Garden.tsx: soil, trunk, leaves, fruit, a breath. */
const PLANTING_MS = 6900;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function GiftFlow({ username, farmName, ownerName, hasOwnFarm, localOnly, onClose }: Props) {
  const setView = useGarden((s) => s.setView);
  const [step, setStep] = useState<Step>("choose");
  const [type, setType] = useState<TreeType>("palm");
  const [sender, setSender] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [problem, setProblem] = useState<{ text: string; field?: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [planted, setPlanted] = useState<GardenTree | null>(null);
  const [copied, setCopied] = useState(false);
  const token = useRef<{ value: string; at: number } | null>(null);
  const spot = useRef<Spot | null>(null);
  const senderField = useRef<HTMLInputElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);
  const api = `/api/farms/${encodeURIComponent(username)}/trees`;

  const prepare = useCallback(async () => {
    const res = await fetch(api, { cache: "no-store" });
    if (!res.ok) throw new Error();
    const body = (await res.json()) as { trees: GardenTree[]; token: string };
    token.current = { value: body.token, at: Date.now() };
    return body.trees;
  }, [api]);

  // Open on the exact clearing where this tree will stand
  useEffect(() => {
    let alive = true;
    const show = (trees: GardenTree[]) => {
      spot.current = chooseSpot(trees);
      if (spot.current) setView({ kind: "preview", type: "palm", spot: spot.current });
      else setProblem({ text: "امتلأت هذه المزرعة بالهدايا، ولم يعد فيها مكان لشجرة جديدة." });
    };
    prepare()
      .then((trees) => {
        if (!alive) return;
        const s = useGarden.getState();
        if (trees.length !== s.garden.trees.length) s.setGarden({ ...s.garden, trees });
        show(trees);
      })
      .catch(() => {
        if (!alive) return;
        setProblem({ text: "الاتصال ضعيف. يمكنك الاختيار والكتابة، وسنحاول من جديد عند الزراعة." });
        show(useGarden.getState().garden.trees);
      });
    return () => {
      alive = false;
    };
  }, [prepare, setView]);

  const pick = (t: TreeType) => {
    setType(t);
    if (spot.current) setView({ kind: "preview", type: t, spot: spot.current });
  };

  const leave = () => {
    onClose();
    setView(planted ? { kind: "tree", id: planted.id } : { kind: "explore" });
  };

  const send = async (): Promise<{ tree?: GardenTree; error?: string; field?: string; retry?: boolean }> => {
    if (!token.current) await prepare();
    const wait = 2700 - (Date.now() - token.current!.at);
    if (wait > 0) await pause(wait);
    const res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, sender, message, website, spot: spot.current?.id ?? null, token: token.current!.value }),
    });
    return res.json();
  };

  const plant = async () => {
    if (sending) return;
    if (message.trim().length < LIMITS.messageMin) {
      setProblem({ text: "اكتب كلمات الإهداء.", field: "message" });
      return messageField.current?.focus();
    }
    if (sender.trim().length < LIMITS.nameMin) {
      setProblem({ text: "اكتب اسمك ليعرف صاحب المزرعة من أهداه.", field: "sender" });
      return senderField.current?.focus();
    }
    setSending(true);
    setProblem(null);
    try {
      let result = await send();
      if (result.retry) {
        token.current = null; // the page sat open too long: renew quietly, once
        result = await send();
      }
      if (!result.tree) {
        setProblem({ text: result.error ?? "تعذّرت الزراعة. أعد المحاولة.", field: result.field });
        return;
      }
      // Saved. Only now does the garden celebrate.
      const tree = result.tree;
      setPlanted(tree);
      setStep("planting");
      setView({ kind: "planting", tree });
      useGarden.getState().addTree(tree);
      const quick = useGarden.getState().failed || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      await pause(quick ? 600 : PLANTING_MS);
      setStep("done");
    } catch {
      setProblem({ text: "انقطع الاتصال قبل أن نتأكد من الحفظ. أعد المحاولة، ولن تتكرر الشجرة." });
    } finally {
      setSending(false);
    }
  };

  if (step === "planting")
    return (
      <p role="status" className="appear absolute inset-x-6 bottom-[max(3rem,env(safe-area-inset-bottom))] text-center" style={{ animationDelay: ".5s" }}>
        <span className="font-sign inline-block rounded-leaf bg-ink/75 px-6 py-2.5 text-2xl text-paper">تُزرع الآن في {farmName}</span>
      </p>
    );

  if (step === "done" && planted)
    return (
      <Panel label="زُرعت شجرتك" onClose={leave}>
        <h2 className="font-sign pe-10 text-[2rem] leading-snug">نبتت هديتك</h2>
        <p className="mt-1.5 leading-relaxed text-ink-soft">{SPECIES[planted.type].name} باسم {planted.sender} صارت جزءًا من {farmName}، وستكبر يومًا بعد يوم.</p>
        {localOnly && <p className="mt-2 text-sm text-clay">نسخة تطوير محلية: حُفظت الشجرة على هذا الجهاز فقط.</p>}
        <div className="mt-4 grid gap-2">
          <button className="btn btn-leaf" onClick={async () => setCopied((await shareLink(`/f/${username}?tree=${planted.id}`, `شجرة من ${planted.sender} في ${farmName}`)) === "copied")}>
            {copied ? <Check /> : <Share />}<span aria-live="polite">{copied ? "نُسخ رابط الشجرة" : `أخبر ${ownerName} بالهدية`}</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn bg-paper-deep !px-3 hover:bg-[#e6d8b5]" onClick={leave}>اقرأ الإهداء</button>
            <Link className="btn bg-paper-deep !px-3 hover:bg-[#e6d8b5]" href="/create">{hasOwnFarm ? "ادخل مزرعتك" : "أنشئ مزرعتك"}</Link>
          </div>
        </div>
      </Panel>
    );

  return (
    <Panel label={`أهدِ شجرة إلى ${ownerName}`} onClose={leave} key={step}>
      {step === "choose" ? (
        <>
          <h2 className="font-sign pe-10 text-[1.75rem] leading-snug sm:text-3xl">أي شجرة تشبه {ownerName}؟</h2>
          <div role="radiogroup" aria-label="نوع الشجرة" className="mt-2 grid grid-cols-5 gap-1 sm:mt-4">
            {TREE_TYPES.map((t) => (
              <button
                key={t} role="radio" aria-checked={t === type} onClick={() => pick(t)} tabIndex={t === type ? 0 : -1} data-type={t}
                onKeyDown={(e) => {
                  const d = e.key === "ArrowLeft" || e.key === "ArrowDown" ? 1 : e.key === "ArrowRight" || e.key === "ArrowUp" ? -1 : 0;
                  if (!d) return;
                  e.preventDefault();
                  const next = TREE_TYPES[(TREE_TYPES.indexOf(t) + d + TREE_TYPES.length) % TREE_TYPES.length];
                  pick(next);
                  (e.currentTarget.parentElement!.querySelector(`[data-type=${next}]`) as HTMLElement).focus();
                }}
                className={`rounded-leaf pt-1 pb-2 transition-colors duration-300 ${t === type ? "bg-[#dfe0b8] text-ink" : "text-ink-soft hover:bg-paper-deep"}`}
              >
                <img src={`/trees/${t}.webp`} alt="" width={120} height={120} className={`mx-auto aspect-square w-full object-contain transition-transform duration-500 ${t === type ? "scale-105" : "scale-90"}`} />
                <span className="block text-sm font-semibold">{SPECIES[t].name.replace("شجرة ", "")}</span>
              </button>
            ))}
          </div>
          <p key={type} className="appear mt-3 text-center text-[1.0625rem] text-ink-soft sm:mt-5">{SPECIES[type].name}.. {SPECIES[type].meaning}</p>
          {problem && <p role="alert" className="mt-2 text-sm text-clay">{problem.text}</p>}
          <button className="btn btn-leaf mt-3 w-full sm:mt-5" onClick={() => { setProblem(null); setStep("write"); }}>اخترت {SPECIES[type].name}</button>
        </>
      ) : (
        <form noValidate onSubmit={(e) => { e.preventDefault(); void plant(); }}>
          <div className="flex items-center gap-1 pe-10">
            <button type="button" className="round -ms-2" onClick={() => setStep("choose")} aria-label="العودة إلى اختيار الشجرة"><Back /></button>
            <h2 className="font-sign text-[1.75rem] leading-snug">إلى {ownerName}</h2>
          </div>
          <label className="mt-1 block">
            <span className="sr-only">كلمات الإهداء</span>
            <textarea
              ref={messageField} value={message} onChange={(e) => { setMessage(e.target.value); setProblem(null); }} maxLength={LIMITS.messageMax} rows={4} enterKeyHint="enter"
              placeholder="اكتب كلماتك هنا، ستبقى مع الشجرة.." aria-invalid={problem?.field === "message"} aria-describedby="gift-problem"
              className="field font-hand resize-none !border-b-0 bg-[linear-gradient(transparent_calc(2.35rem-1.5px),var(--color-line)_calc(2.35rem-1.5px))] bg-[length:100%_2.35rem] bg-local !py-0 !text-[1.4rem] !leading-[2.35rem]"
            />
          </label>
          <div className="mt-2 flex items-end gap-3">
            <label className="flex flex-1 items-baseline gap-2">
              <span className="font-hand text-[1.3rem] text-ink-soft">من</span>
              <input ref={senderField} value={sender} onChange={(e) => { setSender(e.target.value); setProblem(null); }} maxLength={LIMITS.nameMax} placeholder="اسمك" autoComplete="name" enterKeyHint="done" aria-invalid={problem?.field === "sender"} aria-describedby="gift-problem" className="field font-hand !text-[1.4rem]" />
            </label>
            <span className="pb-2 text-xs text-ink-soft" aria-label="الأحرف المتبقية">{arabicNumber(LIMITS.messageMax - message.length)}</span>
          </div>
          <label className="absolute -start-[200vw] h-px w-px overflow-hidden" aria-hidden="true">
            الموقع الإلكتروني<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
          <p id="gift-problem" role="alert" className="mt-2 min-h-5 text-sm text-clay">{problem?.text}</p>
          <button className="btn btn-leaf mt-1 w-full" disabled={sending}>{sending ? "نهيّئ التربة.." : "ازرعها الآن"}</button>
        </form>
      )}
    </Panel>
  );
}
