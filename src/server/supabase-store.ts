import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { TreeType } from "@/garden/species";
import type { GardenTree } from "@/garden/types";
import { supabaseEnv } from "./config";
import { Refusal, type FailureCode, type FarmStore } from "./types";

type TreeRow = { id: string; type: TreeType; pos_x: number; pos_z: number; rotation: number; sender_name: string; message: string; created_at: string };

/** Acts as the visitor: every query is subject to row level security. */
export async function visitorClient() {
  const jar = await cookies();
  return createServerClient(supabaseEnv.url, supabaseEnv.publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Server components cannot write cookies; proxy.ts refreshes them instead.
        }
      },
    },
  });
}

/** Holds the service key. Used for plant_tree() and nothing else. */
const gardener = () =>
  createClient(supabaseEnv.url, supabaseEnv.serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const toTree = (r: TreeRow): GardenTree => ({
  id: r.id, type: r.type, x: r.pos_x, z: r.pos_z, rotation: r.rotation,
  sender: r.sender_name, message: r.message, createdAt: new Date(r.created_at).toISOString(),
});

const KNOWN: FailureCode[] = ["farm_not_found", "spot_taken", "duplicate_gift", "too_many_gifts", "username_taken", "farm_exists", "not_signed_in"];
function refuse(error: { message: string }): never {
  const code = KNOWN.find((k) => error.message.includes(k));
  if (code) throw new Refusal(code);
  throw new Error(`Supabase: ${error.message}`);
}

function refuseAuth(error: { code?: string; status?: number; message: string }): never {
  switch (error.code) {
    case "user_already_exists":
    case "email_exists":
      throw new Refusal("email_taken");
    case "invalid_credentials":
      throw new Refusal("bad_credentials");
    case "email_not_confirmed":
      throw new Refusal("email_unconfirmed");
    case "weak_password":
      throw new Refusal("weak_password");
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      throw new Refusal("slow_down");
  }
  throw new Error(`Supabase auth: ${error.message}`);
}

const TREE_COLUMNS = "id,type,pos_x,pos_z,rotation,sender_name,message,created_at";

export const supabaseStore: FarmStore = {
  mode: "supabase",

  async findFarm(username) {
    const db = await visitorClient();
    const { data: owner, error } = await db.from("profiles").select("id,name,farms(id,name,created_at)").eq("username", username).maybeSingle();
    if (error) refuse(error);
    const farm = owner && ([owner.farms].flat()[0] as { id: string; name: string; created_at: string } | undefined);
    if (!owner || !farm) return null;
    const { data: rows, error: treeError } = await db.from("trees").select(TREE_COLUMNS).eq("farm_id", farm.id).order("created_at").limit(1000);
    if (treeError) refuse(treeError);
    return {
      id: farm.id, ownerId: owner.id, ownerName: owner.name, username, name: farm.name,
      createdAt: farm.created_at, trees: (rows as TreeRow[]).map(toTree),
    };
  },

  async plant(p) {
    const { data, error } = await gardener().rpc("plant_tree", {
      p_farm: p.farmId, p_type: p.type, p_x: p.x, p_z: p.z, p_rotation: p.rotation,
      p_sender: p.sender, p_message: p.message, p_visitor_hash: p.visitorHash, p_content_hash: p.contentHash,
    });
    if (error) refuse(error);
    return toTree(data as TreeRow);
  },

  async me() {
    const db = await visitorClient();
    const { data } = await db.auth.getUser();
    if (!data.user) return null;
    const { data: profile } = await db.from("profiles").select("name,username").eq("id", data.user.id).maybeSingle();
    return { id: data.user.id, name: profile?.name ?? null, username: profile?.username ?? null };
  },

  async signUp({ email, password, origin, ...farm }) {
    const db = await visitorClient();
    const { data: taken } = await db.from("profiles").select("id").eq("username", farm.username).maybeSingle();
    if (taken) throw new Refusal("username_taken");
    const { data, error } = await db.auth.signUp({
      email, password,
      // Kept with the account so the farm can be created once the email is confirmed.
      options: { data: { farm }, emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) refuseAuth(error);
    if (!data.session) return false;
    await this.createFarm(farm);
    return true;
  },

  async signIn(email, password) {
    const db = await visitorClient();
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) refuseAuth(error);
  },

  async signOut() {
    await (await visitorClient()).auth.signOut();
  },

  async createFarm({ name, username, farmName }) {
    const { error } = await (await visitorClient()).rpc("create_farm", { p_name: name, p_username: username, p_farm_name: farmName });
    if (error) refuse(error);
  },

  async renameFarm(farmId, name) {
    // Row level security limits this to the owner's farm; no row back means not theirs.
    const { data, error } = await (await visitorClient()).from("farms").update({ name }).eq("id", farmId).select("id");
    if (error) refuse(error);
    return data.length === 1;
  },

  async removeTree(treeId) {
    const { data, error } = await (await visitorClient()).rpc("remove_tree", { p_tree: treeId });
    if (error) return false;
    return data === true;
  },
};
