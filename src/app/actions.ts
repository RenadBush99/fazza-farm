"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { cleanLine, containsLink, LIMITS, USERNAME } from "@/lib/text";
import { MESSAGES } from "@/server/messages";
import { store } from "@/server/store";
import { Refusal } from "@/server/types";

export type FormState = { error?: string; field?: string; sent?: string; values?: Record<string, string> };

const name = (missing: string) =>
  z.string().transform(cleanLine)
    .refine((s) => s.length >= LIMITS.nameMin, missing)
    .refine((s) => s.length <= LIMITS.nameMax, "الاسم طويل، اختصره قليلًا.")
    .refine((s) => !containsLink(s), "لا يمكن وضع روابط في الاسم.");

const farmSchema = z.object({
  name: name("اكتب اسمك."),
  username: z.string().trim().toLowerCase().regex(USERNAME, "الرابط بالأحرف الإنجليزية والأرقام، من ٣ إلى ٢٤ خانة."),
});
const accountSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("اكتب بريدًا صحيحًا.")),
  password: z.string().min(LIMITS.passwordMin, "كلمة المرور ٨ خانات على الأقل.").max(72, "كلمة المرور طويلة جدًا."),
});

function failed(e: unknown, values: Record<string, string>): FormState {
  if (e instanceof Refusal) {
    const field = e.code === "username_taken" ? "username" : e.code === "email_taken" ? "email" : e.code === "weak_password" ? "password" : undefined;
    return { error: MESSAGES[e.code], field, values };
  }
  console.error(e);
  return { error: "حدث خلل غير متوقع. أعد المحاولة بعد قليل.", values };
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "");

export async function createFarmAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { name: text(form, "name"), username: text(form, "username"), email: text(form, "email") };
  const farm = farmSchema.safeParse(values);
  if (!farm.success) return { error: farm.error.issues[0].message, field: String(farm.error.issues[0].path[0]), values };
  const input = { ...farm.data, farmName: `مزرعة ${farm.data.name}`.slice(0, LIMITS.nameMax) };
  try {
    if (await store.me()) {
      await store.createFarm(input);
    } else {
      const account = accountSchema.safeParse({ email: values.email, password: text(form, "password") });
      if (!account.success) return { error: account.error.issues[0].message, field: String(account.error.issues[0].path[0]), values };
      const h = await headers();
      const host = h.get("x-forwarded-host") ?? h.get("host");
      const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
      const signedIn = await store.signUp({ ...account.data, ...input, origin });
      if (!signedIn) return { sent: account.data.email };
    }
  } catch (e) {
    return failed(e, values);
  }
  redirect(`/f/${input.username}?new=1`);
}

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const values = { email: text(form, "email") };
  const account = z.object({ email: accountSchema.shape.email, password: z.string().min(1, "اكتب كلمة المرور.") }).safeParse({ ...values, password: text(form, "password") });
  if (!account.success) return { error: account.error.issues[0].message, field: String(account.error.issues[0].path[0]), values };
  let username: string | null | undefined;
  try {
    await store.signIn(account.data.email, account.data.password);
    username = (await store.me())?.username;
  } catch (e) {
    return failed(e, values);
  }
  redirect(username ? `/f/${username}` : "/create");
}

export async function signOutAction() {
  await store.signOut();
  redirect("/");
}

export async function renameFarmAction(farmId: string, username: string, value: string): Promise<{ error?: string; name?: string }> {
  const parsed = name("اكتب اسم المزرعة.").safeParse(value);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    if (!(await store.renameFarm(farmId, parsed.data))) return { error: "هذه المزرعة لصاحبها فقط." };
  } catch (e) {
    return { error: failed(e, {}).error };
  }
  revalidatePath(`/f/${username}`);
  return { name: parsed.data };
}

export async function removeTreeAction(treeId: string, username: string): Promise<{ error?: string }> {
  if (!z.uuid().safeParse(treeId).success) return { error: "شجرة غير معروفة." };
  try {
    if (!(await store.removeTree(treeId))) return { error: "يستطيع صاحب المزرعة فقط إزالة شجرة منها." };
  } catch (e) {
    return { error: failed(e, {}).error };
  }
  revalidatePath(`/f/${username}`);
  return {};
}
