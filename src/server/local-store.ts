import "server-only";
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { MIN_TREE_GAP } from "@/garden/plan";
import type { GardenTree } from "@/garden/types";
import { DATA_DIR, seal, unseal } from "./config";
import { Refusal, type Farm, type FarmStore, type NewFarm, type Person } from "./types";

/**
 * Development store: one JSON file on this machine. It behaves like the
 * Supabase store, including limits and ownership, but it is not a database.
 */
type Data = {
  users: { id: string; email: string; salt: string; hash: string; name: string | null; username: string | null }[];
  farms: { id: string; ownerId: string; name: string; createdAt: string }[];
  trees: (GardenTree & { farmId: string; removedAt: string | null })[];
  ledger: { farmId: string; visitor: string; content: string; at: number }[];
};

const scrypt = promisify(scryptCb) as (password: string, salt: string, length: number) => Promise<Buffer>;
const FILE = path.join(DATA_DIR, "fazaa.json");
const COOKIE = "fazaa_session";
const EMPTY: Data = { users: [], farms: [], trees: [], ledger: [] };

async function read(): Promise<Data> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Data;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
    throw e; // never overwrite a file we could not understand
  }
}

// One writer at a time, surviving hot reloads.
const lock = globalThis as typeof globalThis & { __fazaaQueue?: Promise<unknown> };
function change<T>(work: (data: Data) => T | Promise<T>): Promise<T> {
  const run = (lock.__fazaaQueue ?? Promise.resolve()).then(async () => {
    const data = await read();
    const result = await work(data);
    await mkdir(DATA_DIR, { recursive: true });
    const temp = `${FILE}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(data, null, 2));
    await rename(temp, FILE);
    return result;
  });
  lock.__fazaaQueue = run.catch(() => undefined);
  return run;
}

async function sessionUser(data: Data) {
  const raw = unseal("session", (await cookies()).get(COOKIE)?.value);
  if (!raw) return null;
  const [id, until] = raw.split("|");
  return Number(until) > Date.now() ? (data.users.find((u) => u.id === id) ?? null) : null;
}

async function startSession(id: string) {
  const days = 30;
  (await cookies()).set(COOKIE, seal("session", `${id}|${Date.now() + days * 86_400_000}`), {
    httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: days * 86_400,
  });
}

function addFarm(data: Data, userId: string, input: NewFarm) {
  const user = data.users.find((u) => u.id === userId)!;
  if (data.farms.some((f) => f.ownerId === userId)) throw new Refusal("farm_exists");
  if (data.users.some((u) => u.username === input.username)) throw new Refusal("username_taken");
  user.name = input.name;
  user.username = input.username;
  data.farms.push({ id: randomUUID(), ownerId: userId, name: input.farmName, createdAt: new Date().toISOString() });
}

export const localStore: FarmStore = {
  mode: "local",

  async findFarm(username) {
    const data = await read();
    const owner = data.users.find((u) => u.username === username);
    const farm = owner && data.farms.find((f) => f.ownerId === owner.id);
    if (!owner || !farm) return null;
    const trees = data.trees
      .filter((t) => t.farmId === farm.id && !t.removedAt)
      .map(({ farmId: _f, removedAt: _r, ...t }) => t);
    return { id: farm.id, ownerId: owner.id, ownerName: owner.name!, username, name: farm.name, createdAt: farm.createdAt, trees } satisfies Farm;
  },

  plant: (p) =>
    change((data) => {
      if (!data.farms.some((f) => f.id === p.farmId)) throw new Refusal("farm_not_found");
      const now = Date.now();
      data.ledger = data.ledger.filter((l) => l.at > now - 2 * 86_400_000);
      const since = (ms: number) => data.ledger.filter((l) => l.at > now - ms);
      if (since(86_400_000).some((l) => l.farmId === p.farmId && l.visitor === p.visitorHash && l.content === p.contentHash)) throw new Refusal("duplicate_gift");
      if (
        since(600_000).filter((l) => l.visitor === p.visitorHash).length >= 5 ||
        since(86_400_000).filter((l) => l.visitor === p.visitorHash).length >= 25 ||
        since(3_600_000).filter((l) => l.farmId === p.farmId).length >= 60
      ) throw new Refusal("too_many_gifts");
      if (data.trees.some((t) => t.farmId === p.farmId && !t.removedAt && Math.hypot(t.x - p.x, t.z - p.z) < MIN_TREE_GAP)) throw new Refusal("spot_taken");
      const tree: GardenTree = {
        id: randomUUID(), type: p.type, x: p.x, z: p.z, rotation: p.rotation,
        sender: p.sender, message: p.message, createdAt: new Date(now).toISOString(),
      };
      data.trees.push({ ...tree, farmId: p.farmId, removedAt: null });
      data.ledger.push({ farmId: p.farmId, visitor: p.visitorHash, content: p.contentHash, at: now });
      return tree;
    }),

  async me() {
    const user = await sessionUser(await read());
    return user ? ({ id: user.id, name: user.name, username: user.username } satisfies Person) : null;
  },

  async signUp({ email, password, origin: _origin, ...farm }) {
    const salt = randomBytes(16).toString("hex");
    const hash = (await scrypt(password, salt, 64)).toString("hex");
    const id = await change((data) => {
      if (data.users.some((u) => u.email === email)) throw new Refusal("email_taken");
      const user = { id: randomUUID() as string, email, salt, hash, name: null, username: null };
      data.users.push(user);
      addFarm(data, user.id, farm);
      return user.id;
    });
    await startSession(id);
    return true;
  },

  async signIn(email, password) {
    const user = (await read()).users.find((u) => u.email === email);
    const given = await scrypt(password, user?.salt ?? "none", 64);
    if (!user || !timingSafeEqual(given, Buffer.from(user.hash, "hex"))) throw new Refusal("bad_credentials");
    await startSession(user.id);
  },

  async signOut() {
    (await cookies()).delete(COOKIE);
  },

  async createFarm(input) {
    const user = await sessionUser(await read());
    if (!user) throw new Refusal("not_signed_in");
    await change((data) => addFarm(data, user.id, input));
  },

  async renameFarm(farmId, name) {
    const user = await sessionUser(await read());
    return change((data) => {
      const farm = data.farms.find((f) => f.id === farmId && f.ownerId === user?.id);
      if (farm) farm.name = name;
      return !!farm;
    });
  },

  async removeTree(treeId) {
    const user = await sessionUser(await read());
    return change((data) => {
      const tree = data.trees.find((t) => t.id === treeId && !t.removedAt);
      const farm = tree && data.farms.find((f) => f.id === tree.farmId && f.ownerId === user?.id);
      if (tree && farm) tree.removedAt = new Date().toISOString();
      return !!farm;
    });
  },
};
