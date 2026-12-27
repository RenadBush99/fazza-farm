import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { store } from "@/server/store";
import { visitorClient } from "@/server/supabase-store";
import type { NewFarm } from "@/server/types";

/** Lands here from the confirmation email, then finishes creating the farm. */
export async function GET(req: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, req.nextUrl.origin));
  if (store.mode !== "supabase") return to("/");
  const q = req.nextUrl.searchParams;
  const db = await visitorClient();
  const code = q.get("code");
  const tokenHash = q.get("token_hash");
  const { error } = code
    ? await db.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await db.auth.verifyOtp({ token_hash: tokenHash, type: (q.get("type") as EmailOtpType) ?? "email" })
      : { error: new Error("missing code") };
  if (error) return to("/login?confirm=failed");

  const me = await store.me();
  if (me?.username) return to(`/f/${me.username}`);
  const { data } = await db.auth.getUser();
  const farm = data.user?.user_metadata?.farm as NewFarm | undefined;
  if (farm?.username) {
    try {
      await store.createFarm(farm);
      return to(`/f/${farm.username}?new=1`);
    } catch (e) {
      console.warn("[fazaa] could not finish farm after confirmation:", (e as Error).message);
    }
  }
  return to("/create"); // the chosen link was taken meanwhile: pick another
}
