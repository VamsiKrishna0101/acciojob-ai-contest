import type { DbClient } from "../db/client.js";
import { AppError } from "../middleware/errors.js";
import * as profileRepository from "./profile.repository.js";
import type { Profile, ProfileInput } from "./profile.types.js";

export async function getProfile(userId: string, client?: DbClient): Promise<Profile> {
  const profile = await profileRepository.findProfile(userId, client);
  if (!profile) throw new AppError(404, "PROFILE_NOT_FOUND", "This user has no profile.");
  return profile;
}

/** The cart is checked again at preview, so a stricter diet applies to it at once. */
export async function updateProfile(userId: string, profile: ProfileInput): Promise<Profile> {
  await profileRepository.saveProfile(userId, profile);
  return profile;
}
