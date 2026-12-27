import { describe, expect, it } from "vitest";
import { toDatabaseUrl } from "../src/db/address.js";

/** Put together here, so that no line looks like a real address with its password. */
const address = (password: string, place: string) => `postgresql://me:${password}@${place}`;

describe("a database address, as it is copied", () => {
  it.each([
    ["abc", "abc"],
    ["abc%231", "abc%231"],
    ["abc#1/2", "abc%231%2F2"],
    ["12#3", "12%233"],
    ["a@b", "a%40b"],
    ["50%40#1", "50%2540%231"],
    ["[x#1]", "x%231"],
  ])("writes the password %j as %j", (password, encoded) => {
    const place = "db.example.com:5432/app";
    expect(toDatabaseUrl(` ${address(password, place)}\n`)).toBe(address(encoded, place));
  });

  it.each([
    ["db.example.com/app?note=a@b", "db.example.com/app?note=a@b"],
    ["one.neon.tech/db?sslmode=require&a=1", "one.neon.tech/db?sslmode=verify-full&a=1"],
    ["one.pooler.supabase.com:5432/db", "one.pooler.supabase.com:5432/db?sslmode=no-verify"],
  ])("turns %j into %j", (place, expected) => {
    expect(toDatabaseUrl(address("abc", place))).toBe(address("abc", expected));
  });

  it.each(["postgres://db.example.com/app", "postgres://me@127.0.0.1:5432/app"])("leaves %j as it is", (copied) => {
    expect(toDatabaseUrl(copied)).toBe(copied);
  });

  it.each([
    ["quotes", (it: string) => `"${it}"`],
    ["the whole line", (it: string) => `DATABASE_URL="${it}"`],
  ])("accepts %s pasted into a host's settings", (_, paste) => {
    const copied = address("x#1", "db.example.com/app");
    expect(toDatabaseUrl(paste(copied))).toBe(address("x%231", "db.example.com/app"));
  });

  it("says so when the password was never filled in", () => {
    const copied = address("[YOUR-PASSWORD]", "db.example.com:5432/postgres");
    expect(() => toDatabaseUrl(copied)).toThrow("Write your own password into DATABASE_URL.");
  });
});
