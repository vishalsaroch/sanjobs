let bearerToken: string | null = null;

export function setAuthToken(token: string | null) {
  bearerToken = token;
}

export function getAuthToken(): string | null {
  return bearerToken;
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (bearerToken) {
    headers.set("Authorization", `Bearer ${bearerToken}`);
  }

  const response = await fetch(url, { ...options, headers });
  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error("Invalid server response.");
  }

  if (!response.ok) {
    const errMsg =
      typeof parsed.error === "string" ? parsed.error : `Request failed (${response.status})`;
    throw new Error(errMsg);
  }

  return parsed as T;
}
