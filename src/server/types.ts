import type { TreeType } from "@/garden/species";
import type { GardenTree } from "@/garden/types";

export type Farm = {
  id: string;
  ownerId: string;
  ownerName: string;
  username: string;
  name: string;
  createdAt: string;
  trees: GardenTree[];
};

/** Signed-in person; `username` is null until they have finished creating a farm. */
export type Person = { id: string; name: string | null; username: string | null };

export type Planting = {
  farmId: string;
  type: TreeType;
  x: number;
  z: number;
  rotation: number;
  sender: string;
  message: string;
  visitorHash: string;
  contentHash: string;
};

export type FailureCode =
  | "farm_not_found"
  | "farm_full"
  | "spot_taken"
  | "duplicate_gift"
  | "too_many_gifts"
  | "username_taken"
  | "farm_exists"
  | "email_taken"
  | "bad_credentials"
  | "email_unconfirmed"
  | "weak_password"
  | "not_signed_in"
  | "slow_down"
  | "unavailable";

/** An expected refusal with a message a person can act on. */
export class Refusal extends Error {
  constructor(public code: FailureCode) {
    super(code);
  }
}

export type NewFarm = { name: string; username: string; farmName: string };

export interface FarmStore {
  mode: "supabase" | "local" | "unconfigured";
  findFarm(username: string): Promise<Farm | null>;
  plant(planting: Planting): Promise<GardenTree>;
  me(): Promise<Person | null>;
  /** Returns true when signed in immediately, false when an email must be confirmed first. */
  signUp(input: { email: string; password: string; origin: string } & NewFarm): Promise<boolean>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  createFarm(input: NewFarm): Promise<void>;
  renameFarm(farmId: string, name: string): Promise<boolean>;
  removeTree(treeId: string): Promise<boolean>;
}
