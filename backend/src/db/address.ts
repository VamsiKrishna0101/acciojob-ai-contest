/**
 * Makes a database address work the way it is copied from Neon or Supabase:
 * - In the settings of a host, people paste the whole line from .env, or the quotes around the address.
 * - A password may have "#", "@" or "/" in it. In an address, these have to be written in another way.
 * - Neon's address says sslmode=require. The driver already checks the certificate then, but warns about the word.
 * - Supabase signs its certificates itself, so the connection is encrypted but the certificate can't be checked.
 */
export function toDatabaseUrl(copied: string): string {
  const address = copied
    .trim()
    .replace(/^DATABASE_URL\s*=\s*/i, "")
    .replace(/^(["'])(.*)\1$/s, "$2")
    // Supabase writes [YOUR-PASSWORD], and people leave the brackets there.
    .replace(/:\[(.*)\]@/s, ":$1@");
  if (/:YOUR[^@]*PASSWORD@/i.test(address)) throw new Error("Write your own password into DATABASE_URL.");

  const encoded = isEncoded(address) ? address : encodePassword(address);
  if (!URL.canParse(encoded)) return address;
  const url = new URL(encoded);
  if (/\.supabase\.(co|com)$/.test(url.hostname)) url.searchParams.set("sslmode", "no-verify");
  else if (url.searchParams.get("sslmode") === "require") url.searchParams.set("sslmode", "verify-full");
  return url.href;
}

/** A "#" is never part of a proper database address. And if it has an "@", a user is found in front of it. */
function isEncoded(address: string): boolean {
  if (address.includes("#") || !URL.canParse(address)) return false;
  return !address.includes("@") || new URL(address).username !== "";
}

function encodePassword(address: string): string {
  return address.replace(
    /^(postgres(?:ql)?:\/\/[^:/@]+:)(.*)(@[^@]+)$/s,
    (_, start: string, password: string, end: string) => start + encodeURIComponent(password) + end,
  );
}
