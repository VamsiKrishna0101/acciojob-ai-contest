import { cookies } from "next/headers";

export const SESSION_COOKIE = "twiggy_token";
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

/**
 * The backend token lives in an httpOnly cookie, so no script in the page can read
 * it. SameSite=Lax keeps other websites from using it to send requests.
 */
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP_COOKIES,
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
} as const;

export async function isLoggedIn(): Promise<boolean> {
  return (await cookies()).has(SESSION_COOKIE);
}
