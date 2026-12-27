import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// Read through a variable so values come from the running server rather than
// being frozen into the bundle at build time.
const env = process.env;

export const supabaseEnv = {
  url: env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  publicKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  serviceKey: env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SECRET_KEY ?? "",
};

export const DATA_DIR = path.resolve(/* turbopackIgnore: true */ env.FAZAA_DATA_DIR ?? path.join(process.cwd(), ".data"));

const configured = Object.values(supabaseEnv).filter(Boolean).length;

/**
 * supabase      all three variables are present
 * local         none are: a JSON file on this machine, for development
 * unconfigured  half configured, or a serverless host whose disk is thrown away
 */
export const storeMode: "supabase" | "local" | "unconfigured" =
  configured === 3 ? "supabase" : configured === 0 && !env.VERCEL ? "local" : "unconfigured";

if (storeMode === "unconfigured") {
  console.error("[fazaa] Supabase is not fully configured; farms and gifts are disabled. See README.md → Production.");
}

let cachedSecret: string | null = null;
function secret(): string {
  if (cachedSecret) return cachedSecret;
  if (supabaseEnv.serviceKey) {
    cachedSecret = createHash("sha256").update(`fazaa-farm:${supabaseEnv.serviceKey}`).digest("hex");
  } else {
    const file = path.join(DATA_DIR, "secret");
    try {
      cachedSecret = readFileSync(file, "utf8");
    } catch {
      mkdirSync(DATA_DIR, { recursive: true });
      cachedSecret = randomBytes(32).toString("hex");
      writeFileSync(file, cachedSecret, { mode: 0o600 });
    }
  }
  return cachedSecret;
}

export const keyedHash = (purpose: string, value: string) =>
  createHmac("sha256", secret()).update(`${purpose}\0${value}`).digest("base64url");

export function seal(purpose: string, value: string): string {
  return `${value}.${keyedHash(purpose, value)}`;
}

export function unseal(purpose: string, sealed: string | undefined): string | null {
  if (!sealed) return null;
  const cut = sealed.lastIndexOf(".");
  if (cut < 0) return null;
  const value = sealed.slice(0, cut);
  const given = Buffer.from(sealed.slice(cut + 1));
  const expected = Buffer.from(keyedHash(purpose, value));
  return given.length === expected.length && timingSafeEqual(given, expected) ? value : null;
}
