import { after, NextResponse, type NextRequest } from "next/server";
import { checkGiftToken, giftSchema, issueGiftToken, plantGift, visitorAddress } from "@/server/gifts";
import { MESSAGES } from "@/server/messages";
import { store } from "@/server/store";
import { Refusal } from "@/server/types";

type Context = { params: Promise<{ username: string }> };

const say = (message: string, status: number, extra: object = {}) => NextResponse.json({ error: message, ...extra }, { status });

/** Current trees, plus a fresh token for whoever is about to write a dedication. */
export async function GET(_req: NextRequest, { params }: Context) {
  try {
    const farm = await store.findFarm((await params).username.toLowerCase());
    if (!farm) return say(MESSAGES.farm_not_found, 404);
    return NextResponse.json({ trees: farm.trees, token: issueGiftToken(farm.id) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return say("تعذّر الوصول إلى المزرعة الآن. أعد المحاولة بعد قليل.", 500);
  }
}

export async function POST(req: NextRequest, { params }: Context) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return say("طلب غير مسموح.", 403);

  const text = await req.text();
  if (text.length > 8000) return say("الإهداء طويل، اختصره قليلًا.", 413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return say("طلب غير مفهوم.", 400);
  }

  const parsed = giftSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return say(issue.message, 422, { field: issue.path[0] });
  }

  try {
    const farm = await store.findFarm((await params).username.toLowerCase());
    if (!farm) return say(MESSAGES.farm_not_found, 404);
    const token = checkGiftToken(parsed.data.token, farm.id);
    if (token === "expired") return say("بقيت الصفحة مفتوحة طويلًا. أعد المحاولة الآن.", 409, { retry: true });
    if (token === "too_fast" || parsed.data.website) return say("تمهّل لحظة، ثم أعد المحاولة.", 429);
    const tree = await plantGift(farm, parsed.data, visitorAddress(req.headers));
    after(() => console.info(`[fazaa] planted ${tree.type} on farm ${farm.id}`));
    return NextResponse.json({ tree }, { status: 201 });
  } catch (e) {
    if (e instanceof Refusal) return say(MESSAGES[e.code], e.code === "too_many_gifts" ? 429 : e.code === "unavailable" ? 503 : 409);
    console.error(e);
    return say("تعذّرت الزراعة الآن، ولم يُحفظ الإهداء. أعد المحاولة بعد قليل.", 500);
  }
}
