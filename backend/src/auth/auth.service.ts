import { createHash, randomBytes } from "node:crypto";
import { CITY_CENTRES } from "../catalog/eta.js";
import { db, type DbClient } from "../db/client.js";
import { publish } from "../events/events.js";
import { AppError } from "../middleware/errors.js";
import * as profileRepository from "../profile/profile.repository.js";
import * as authRepository from "./auth.repository.js";
import type { AppName, EvalProfile, LoginInput, SignupInput } from "./auth.types.js";
import { hashPassword, verifyPassword } from "./password.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const LOGIN_TOKEN_DAYS = 30;
const EVAL_TOKEN_DAYS = 7;

export async function signup({ email, password, profile }: SignupInput): Promise<string> {
  const passwordHash = await hashPassword(password);
  return db.transaction(async (tx) => {
    const userId = await authRepository.createUser({ email, passwordHash }, tx);
    if (!userId) throw new AppError(409, "EMAIL_TAKEN", "This email already has an account.");
    await profileRepository.saveProfile(userId, profile, tx);
    return issueToken(userId, LOGIN_TOKEN_DAYS, tx);
  });
}

export async function login({ email, password }: LoginInput): Promise<string> {
  const user = await authRepository.findUserByEmail(email);
  const passwordMatches = await verifyPassword(password, user?.passwordHash);
  if (!user || !passwordMatches) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password.");
  }
  return issueToken(user.id, LOGIN_TOKEN_DAYS);
}

/** Creates a fresh user with the given profile, for automated tests. */
export async function createEvalToken({ budget, ...profile }: EvalProfile): Promise<string> {
  return db.transaction(async (tx) => {
    const userId = await authRepository.createUser({}, tx);
    if (!userId) throw new Error("Could not create an eval user.");
    await profileRepository.saveProfile(
      userId,
      {
        ...profile,
        name: null,
        budget: budget ?? null,
        address: `City centre, ${profile.city}`,
        ...CITY_CENTRES[profile.city],
      },
      tx,
    );
    return issueToken(userId, EVAL_TOKEN_DAYS, tx);
  });
}

/** A separate token for one app, such as Claude Code, so each app can be disconnected on its own. */
export function createMcpToken(userId: string, app: AppName): Promise<string> {
  return db.transaction(async (tx) => {
    await authRepository.revokeUnusedTokens(userId, app, tx);
    return issueToken(userId, LOGIN_TOKEN_DAYS, tx, app);
  });
}

export const listApps = authRepository.findApps;

/** Called for every MCP request. The "Connect apps" page shows it at once. */
export async function noteAppUse(token: string): Promise<void> {
  const userId = await authRepository.touchApp(hashToken(token));
  if (userId) publish(userId, { type: "app" });
}

export async function disconnectApp(userId: string, id: string): Promise<void> {
  if (!(await authRepository.revokeApp(userId, id))) throw new AppError(404, "APP_NOT_FOUND", "This app is not connected.");
}

export function findUserIdByToken(token: string): Promise<string | undefined> {
  return authRepository.findUserIdByTokenHash(hashToken(token));
}

export function logout(token: string): Promise<void> {
  return authRepository.revokeToken(hashToken(token));
}

async function issueToken(userId: string, days: number, client: DbClient = db, app?: AppName): Promise<string> {
  const token = `twg_${randomBytes(32).toString("base64url")}`;
  const expiresAt = new Date(Date.now() + days * DAY_MS);
  await authRepository.saveToken({ userId, tokenHash: hashToken(token), expiresAt, app }, client);
  return token;
}

/** Tokens are long and random, so a fast hash is enough (unlike passwords). */
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
