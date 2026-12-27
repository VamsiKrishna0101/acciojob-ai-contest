import { cookies } from "next/headers";
import { BACKEND_URL, cookieOptions, SESSION_COOKIE } from "@/lib/session";

// Every /api call from the browser comes here first. This adds the user's token and
// passes the request on, streams included.

export const maxDuration = 300;

/** These return a new token, which goes into the cookie and not to the page. */
const SIGN_IN_PATHS = ["auth/signup", "auth/login", "eval/token"];

async function forward(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.map(encodeURIComponent).join("/");
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  let response: Response;
  try {
    response = await fetch(`${BACKEND_URL}/api/${path}${new URL(request.url).search}`, {
      method: request.method,
      headers: {
        "Content-Type": request.headers.get("content-type") ?? "application/json",
        ...(token && !SIGN_IN_PATHS.includes(path) && { Authorization: `Bearer ${token}` }),
      },
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return Response.json(
      { error: { code: "BACKEND_UNREACHABLE", message: "The kitchen is waking up. Try again in a moment." } },
      { status: 502 },
    );
  }

  if (SIGN_IN_PATHS.includes(path) && response.ok) {
    const { token } = (await response.json()) as { token: string };
    jar.set(SESSION_COOKIE, token, cookieOptions);
    return Response.json({ ok: true });
  }
  const expired = response.status === 401 && !SIGN_IN_PATHS.includes(path);
  if (path === "auth/logout" || expired) jar.delete(SESSION_COOKIE);

  const headers = new Headers({ "Cache-Control": "no-cache, no-transform" });
  for (const name of ["content-type", "x-vercel-ai-ui-message-stream", "retry-after"]) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}

export { forward as DELETE, forward as GET, forward as POST, forward as PUT };
