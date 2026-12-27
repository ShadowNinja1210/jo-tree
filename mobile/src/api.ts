// The same API the website's server and the MCP server use.
const BASE = process.env.EXPO_PUBLIC_API_URL ?? "https://jo-tree.vercel.app";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function request<T>(path: string, { token, body }: { token?: string; body?: unknown } = {}) {
  let response: Response;
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: token ? { authorization: `Bearer ${token}` } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not reach JoTree. Check your connection.");
  }
  const data = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? `JoTree answered ${response.status}.`);
  return data as T;
}
