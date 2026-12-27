import "server-only";
import { storeMode } from "./config";
import { localStore } from "./local-store";
import { supabaseStore } from "./supabase-store";
import { Refusal, type FarmStore } from "./types";

const unavailable = async (): Promise<never> => {
  throw new Refusal("unavailable");
};

/** Refuses loudly instead of pretending to save. The sample garden still works. */
const closedStore: FarmStore = {
  mode: "unconfigured",
  findFarm: async () => null,
  me: async () => null,
  signOut: async () => undefined,
  plant: unavailable,
  signUp: unavailable,
  signIn: unavailable,
  createFarm: unavailable,
  renameFarm: unavailable,
  removeTree: unavailable,
};

export const store: FarmStore = storeMode === "supabase" ? supabaseStore : storeMode === "local" ? localStore : closedStore;
