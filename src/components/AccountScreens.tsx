"use client";
import Link from "next/link";
import { useActionState, useEffect, useState, type InputHTMLAttributes } from "react";
import { createFarmAction, signInAction, type FormState } from "@/app/actions";
import type { GardenInfo } from "@/garden/types";
import { LIMITS } from "@/lib/text";
import { Panel } from "./Panel";
import { useStage } from "./Stage";
import { useRouter } from "next/navigation";

type Mode = "supabase" | "local" | "unconfigured";

function Notice({ mode }: { mode: Mode }) {
  if (mode === "supabase") return null;
  return (
    <p className="mt-3 rounded-leaf bg-paper-deep px-4 py-2.5 text-sm leading-relaxed">
      {mode === "local"
        ? "نسخة تطوير محلية: الحساب والمزرعة يُحفظان على هذا الجهاز فقط، وليسا في قاعدة بيانات دائمة."
        : "التخزين الدائم غير مفعّل على هذا الموقع بعد، لذلك لا يمكن إنشاء المزارع الآن. يمكنك التجوّل في المزرعة النموذجية."}
    </p>
  );
}

function Field({ label, hint, state, ...input }: { label: string; hint?: string; state: FormState } & InputHTMLAttributes<HTMLInputElement>) {
  const bad = state.field === input.name;
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <input className="field" aria-invalid={bad} defaultValue={state.values?.[input.name!]} {...input} />
      {bad ? <span role="alert" className="mt-1 block text-sm text-clay">{state.error}</span> : hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function CreateScreen({ garden, signedIn, mode }: { garden: GardenInfo; signedIn: boolean; mode: Mode }) {
  useStage(garden, () => ({ kind: "landing" }));
  const router = useRouter();
  const [state, action, pending] = useActionState(createFarmAction, {});
  const [username, setUsername] = useState("");
  const [host, setHost] = useState("");
  useEffect(() => setHost(window.location.host), []);

  return (
    <main className="pointer-events-none fixed inset-0">
      <Panel label="أنشئ مزرعتك" onClose={() => router.push("/")} tall solo>
        {state.sent ? (
          <>
            <h1 className="font-sign pe-10 text-3xl">بقيت خطوة واحدة</h1>
            <p className="mt-2 leading-relaxed">أرسلنا رسالة إلى <bdi className="font-semibold">{state.sent}</bdi>. افتح الرابط الذي فيها لتُفتح لك مزرعتك.</p>
            <p className="mt-2 text-sm text-ink-soft">إن لم تجدها، ابحث في البريد غير المرغوب.</p>
          </>
        ) : (
          <form action={action} noValidate>
            <h1 className="font-sign pe-10 text-3xl">أنشئ مزرعتك</h1>
            <p className="mt-1 text-ink-soft">أرض خضراء باسمك، يملؤها أحبابك.</p>
            <Notice mode={mode} />
            <fieldset disabled={mode === "unconfigured" || pending} className="mt-4 space-y-3.5">
              <Field label="اسمك" name="name" state={state} autoComplete="name" placeholder="رناد" maxLength={34} hint="سيظهر على لوحة المزرعة" />
              <Field
                label="رابط مزرعتك" name="username" state={state} dir="ltr" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="renad" maxLength={24}
                onChange={(e) => setUsername(e.target.value.trim().toLowerCase())}
                hint={username ? undefined : "بالأحرف الإنجليزية والأرقام"}
              />
              {username && state.field !== "username" && <p dir="ltr" className="!mt-1 truncate text-end text-xs text-ink-soft">{host}/f/{username}</p>}
              {!signedIn && (
                <>
                  <Field label="البريد الإلكتروني" name="email" type="email" dir="ltr" state={state} autoComplete="email" inputMode="email" placeholder="you@example.com" />
                  <Field label="كلمة المرور" name="password" type="password" dir="ltr" state={state} autoComplete="new-password" minLength={LIMITS.passwordMin} hint="٨ خانات على الأقل" />
                </>
              )}
              {state.error && !state.field && <p role="alert" className="text-sm text-clay">{state.error}</p>}
              <button className="btn btn-leaf w-full">{pending ? "نجهّز الأرض.." : "افتح مزرعتي"}</button>
            </fieldset>
            {!signedIn && <p className="mt-3 text-center text-sm text-ink-soft">لديك مزرعة؟ <Link href="/login" className="font-semibold text-ink underline underline-offset-4">ادخل إليها</Link></p>}
          </form>
        )}
      </Panel>
    </main>
  );
}

export function LoginScreen({ garden, confirmFailed, mode }: { garden: GardenInfo; confirmFailed: boolean; mode: Mode }) {
  useStage(garden, () => ({ kind: "landing" }));
  const router = useRouter();
  const [state, action, pending] = useActionState(signInAction, {});
  return (
    <main className="pointer-events-none fixed inset-0">
      <Panel label="الدخول إلى مزرعتك" onClose={() => router.push("/")}>
        <form action={action} noValidate>
          <h1 className="font-sign pe-10 text-3xl">أهلًا بعودتك</h1>
          <p className="mt-1 text-ink-soft">ادخل لترى ما زُرع لك في غيابك.</p>
          {confirmFailed && <p role="alert" className="mt-2 text-sm text-clay">انتهت صلاحية رابط التأكيد أو فُتح في متصفح آخر. جرّب الدخول مباشرة.</p>}
          <Notice mode={mode} />
          <fieldset disabled={mode === "unconfigured" || pending} className="mt-4 space-y-3.5">
            <Field label="البريد الإلكتروني" name="email" type="email" dir="ltr" state={state} autoComplete="email" inputMode="email" />
            <Field label="كلمة المرور" name="password" type="password" dir="ltr" state={state} autoComplete="current-password" />
            {state.error && !state.field && <p role="alert" className="text-sm text-clay">{state.error}</p>}
            <button className="btn btn-leaf w-full">{pending ? "نفتح البوابة.." : "ادخل"}</button>
          </fieldset>
          <p className="mt-3 text-center text-sm text-ink-soft">ليست لديك مزرعة؟ <Link href="/create" className="font-semibold text-ink underline underline-offset-4">أنشئ واحدة</Link></p>
        </form>
      </Panel>
    </main>
  );
}
