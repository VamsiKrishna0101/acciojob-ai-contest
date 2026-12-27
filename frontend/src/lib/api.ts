export class ApiError extends Error {
  constructor(
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the backend through /api. Throws an Error with a message fit for the user. */
export async function api<T>(
  path: string,
  options: { method?: string; body?: object | Blob; signal?: AbortSignal } = {},
): Promise<T> {
  const isFile = options.body instanceof Blob; // It brings its own content type.
  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers: options.body && !isFile ? { "Content-Type": "application/json" } : undefined,
    body: isFile ? (options.body as Blob) : options.body && JSON.stringify(options.body),
    signal: options.signal,
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // The session ended. On the login page itself, 401 means a wrong password.
    if (response.status === 401 && !path.startsWith("/auth")) window.location.assign("/login");
    throw new ApiError(data?.error?.code, toYou(data?.error?.message ?? "Something went wrong. Try again."));
  }
  return data as T;
}

/** The backend writes for people and for AI models: "the user's budget" is "your budget" on a page, and advice to the model is left out. */
export const toYou = (text: string) =>
  text
    .replaceAll(/ Ask the user [^.]*\./g, "")
    .replaceAll("the user's", "your")
    .replaceAll("the user asks", "you ask")
    .replaceAll("the user", "you");

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";
