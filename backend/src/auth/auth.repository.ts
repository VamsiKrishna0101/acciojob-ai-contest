import { and, desc, eq, gt, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { apiTokens, users } from "../db/schema.js";
import type { AppName } from "./auth.types.js";

const isValid = and(isNull(apiTokens.revokedAt), gt(apiTokens.expiresAt, sql`now()`));

/** Returns undefined if the email is already taken. */
export async function createUser(
  user: { email?: string; passwordHash?: string },
  client: DbClient,
): Promise<string | undefined> {
  const [row] = await client
    .insert(users)
    .values(user)
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id });
  return row?.id;
}

export async function findUserByEmail(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function saveToken(
  token: { userId: string; tokenHash: string; expiresAt: Date; app?: AppName },
  client: DbClient,
) {
  await client.insert(apiTokens).values(token);
}

export async function findUserIdByTokenHash(tokenHash: string): Promise<string | undefined> {
  const [row] = await db
    .select({ userId: apiTokens.userId })
    .from(apiTokens)
    .where(and(eq(apiTokens.tokenHash, tokenHash), isValid));
  return row?.userId;
}

export async function revokeToken(tokenHash: string) {
  await db
    .update(apiTokens)
    .set({ revokedAt: sql`now()` })
    .where(eq(apiTokens.tokenHash, tokenHash));
}

// ---------- Connected apps ----------

export function findApps(userId: string) {
  return db
    .select({
      id: apiTokens.id,
      app: apiTokens.app,
      createdAt: apiTokens.createdAt,
      lastUsedAt: apiTokens.lastUsedAt,
      expiresAt: apiTokens.expiresAt,
    })
    .from(apiTokens)
    .where(and(eq(apiTokens.userId, userId), isNotNull(apiTokens.app), isValid))
    .orderBy(desc(apiTokens.createdAt));
}

/** Notes that an app was here, at most once per 10 seconds. Returns the user if there was something to note. */
export async function touchApp(tokenHash: string): Promise<string | undefined> {
  const [row] = await db
    .update(apiTokens)
    .set({ lastUsedAt: sql`now()` })
    .where(
      and(
        eq(apiTokens.tokenHash, tokenHash),
        isNotNull(apiTokens.app),
        or(isNull(apiTokens.lastUsedAt), lt(apiTokens.lastUsedAt, sql`now() - interval '10 seconds'`)),
      ),
    )
    .returning({ userId: apiTokens.userId });
  return row?.userId;
}

/** False if this user has no such app. */
export async function revokeApp(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .update(apiTokens)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(apiTokens.id, id), eq(apiTokens.userId, userId), isNotNull(apiTokens.app), isValid))
    .returning({ id: apiTokens.id });
  return rows.length > 0;
}

/** Tokens for this app that nobody ever used: the new one takes their place. */
export async function revokeUnusedTokens(userId: string, app: AppName, client: DbClient) {
  await client
    .update(apiTokens)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(apiTokens.userId, userId), eq(apiTokens.app, app), isNull(apiTokens.lastUsedAt), isValid));
}
