import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db, type DbClient } from "../db/client.js";
import { apiTokens, users } from "../db/schema.js";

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
  token: { userId: string; tokenHash: string; expiresAt: Date },
  client: DbClient,
) {
  await client.insert(apiTokens).values(token);
}

export async function findUserIdByTokenHash(tokenHash: string): Promise<string | undefined> {
  const [row] = await db
    .select({ userId: apiTokens.userId })
    .from(apiTokens)
    .where(
      and(
        eq(apiTokens.tokenHash, tokenHash),
        isNull(apiTokens.revokedAt),
        gt(apiTokens.expiresAt, sql`now()`),
      ),
    );
  return row?.userId;
}

export async function revokeToken(tokenHash: string) {
  await db
    .update(apiTokens)
    .set({ revokedAt: sql`now()` })
    .where(eq(apiTokens.tokenHash, tokenHash));
}
