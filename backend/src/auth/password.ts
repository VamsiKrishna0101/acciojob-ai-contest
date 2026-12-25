import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// scrypt settings recommended by OWASP for about 32 MB of memory per hash.
const OPTIONS: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const KEY_BYTES = 32;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, OPTIONS, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/** Stored as "salt:hash", both in hex. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

/**
 * With no stored hash (unknown email) it still does the slow work, so response
 * time does not reveal which emails have accounts.
 */
export async function verifyPassword(password: string, stored?: string | null): Promise<boolean> {
  const [salt = "", hash = ""] = (stored ?? "").split(":");
  const actual = await derive(password, Buffer.from(salt, "hex"));
  const expected = Buffer.from(hash, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
