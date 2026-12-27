import "server-only";
import { chooseSpot } from "@/garden/plan";
import { isTreeType } from "@/garden/species";
import type { GardenTree } from "@/garden/types";
import { cleanLine, cleanText, containsLink, LIMITS } from "@/lib/text";
import { z } from "zod";
import { keyedHash, seal, unseal } from "./config";
import { store } from "./store";
import { Refusal, type Farm } from "./types";

const MIN_WRITING_MS = 2500;
const TOKEN_LIFE_MS = 2 * 3_600_000;

export const giftSchema = z.object({
  type: z.custom<GardenTree["type"]>(isTreeType, "اختر نوع الشجرة."),
  sender: z.string().max(400).transform(cleanLine)
    .refine((s) => s.length >= LIMITS.nameMin, "اكتب اسمك ليعرف صاحب المزرعة من أهداه.")
    .refine((s) => s.length <= LIMITS.nameMax, "الاسم طويل، اختصره قليلًا.")
    .refine((s) => !containsLink(s), "لا يمكن وضع روابط في الاسم."),
  message: z.string().max(3000).transform(cleanText)
    .refine((s) => s.length >= LIMITS.messageMin, "اكتب كلمات الإهداء.")
    .refine((s) => s.length <= LIMITS.messageMax, "الإهداء طويل، اختصره قليلًا.")
    .refine((s) => !containsLink(s), "لا يمكن وضع روابط في الإهداء."),
  spot: z.number().int().min(0).max(5000).nullish(),
  token: z.string().max(300),
  /** Invisible to people. Anything here means a bot filled in the form. */
  website: z.string().max(500).optional(),
});

/** Proves the form was opened on this farm, recently, and by something that took time to write. */
export const issueGiftToken = (farmId: string) => seal("gift", `${farmId}|${Date.now()}`);

export function checkGiftToken(token: string, farmId: string): "ok" | "too_fast" | "expired" {
  const [id, at] = (unseal("gift", token) ?? "").split("|");
  if (id !== farmId) return "expired";
  const age = Date.now() - Number(at);
  return age > TOKEN_LIFE_MS ? "expired" : age < MIN_WRITING_MS ? "too_fast" : "ok";
}

export function visitorAddress(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

export async function plantGift(farm: Farm, gift: z.infer<typeof giftSchema>, address: string): Promise<GardenTree> {
  const standing = [...farm.trees] as { x: number; z: number }[];
  for (let attempt = 0; ; attempt++) {
    const spot = chooseSpot(standing, attempt === 0 ? gift.spot : null);
    if (!spot) throw new Refusal("farm_full");
    try {
      return await store.plant({
        farmId: farm.id, type: gift.type, x: spot.x, z: spot.z,
        rotation: +(Math.random() * Math.PI * 2).toFixed(3),
        sender: gift.sender, message: gift.message,
        visitorHash: keyedHash("visitor", address),
        contentHash: keyedHash("content", gift.message.replace(/[\s\p{P}\p{M}]/gu, "")),
      });
    } catch (e) {
      // Someone planted here a moment ago: move along to the next clearing.
      if (!(e instanceof Refusal && e.code === "spot_taken") || attempt >= 5) throw e;
      standing.push(spot);
    }
  }
}
