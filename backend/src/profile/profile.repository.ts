import { eq, getTableColumns } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { profiles } from "../db/schema.js";
import type { Profile, ProfileInput } from "./profile.types.js";

const { userId: _userId, ...profileColumns } = getTableColumns(profiles);

export async function findProfile(userId: string, client: DbClient = db): Promise<Profile | undefined> {
  const [profile] = await client
    .select(profileColumns)
    .from(profiles)
    .where(eq(profiles.userId, userId));
  return profile;
}

export async function saveProfile(userId: string, profile: ProfileInput, client: DbClient = db) {
  await client
    .insert(profiles)
    .values({ userId, ...profile })
    .onConflictDoUpdate({ target: profiles.userId, set: profile });
}
