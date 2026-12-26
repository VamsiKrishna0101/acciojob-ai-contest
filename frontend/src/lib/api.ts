export class ApiError extends Error {
  constructor(
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

/** Calls the backend through /api. Throws an Error with a message fit for the user. */
export async function api<T>(path: string, options: { method?: string; body?: object } = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers: options.body && { "Content-Type": "application/json" },
    body: options.body && JSON.stringify(options.body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // The session ended. On the login page itself, 401 means a wrong password.
    if (response.status === 401 && !path.startsWith("/auth")) window.location.assign("/login");
    throw new ApiError(data?.error?.code, data?.error?.message ?? "Something went wrong. Try again.");
  }
  return data as T;
}

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Try again.");
