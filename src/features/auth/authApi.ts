type Credentials = { email: string; password: string };

type AuthRequest =
  | { mode: "login"; credentials: Credentials }
  | { mode: "register"; credentials: Credentials & { username: string } };

export async function authenticate(request: AuthRequest, signal: AbortSignal) {
  const registering = request.mode === "register";
  const fallback = registering
    ? "Unable to create an account. Please try again."
    : "Unable to log in. Please try again.";

  const response = await fetch(`/api/auth/${request.mode}`, {
    credentials: "same-origin",
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request.credentials),
    signal,
  });

  if (!response.ok) {
    if (!registering && (response.status === 401 || response.status === 404)) {
      throw new Error("Check your email and password, then try again.");
    }
    if (registering && [401, 409, 422].includes(response.status)) {
      const problem: { detail?: string; errors?: string[] } | null =
        await response.json().catch(() => null);
      throw new Error(
        problem?.detail ||
          problem?.errors?.join(" ") ||
          (response.status === 409
            ? "This email or username is already in use."
            : fallback),
      );
    }
    throw new Error(fallback);
  }

  const { accessToken }: { accessToken?: string } = await response.json();
  if (!accessToken) throw new Error(fallback);
  return accessToken;
}

let pendingRefresh: Promise<string | null> | undefined;

export function refreshSession() {
  if (pendingRefresh) return pendingRefresh;

  async function refresh() {
    const response = await fetch("/api/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    });
    if (response.status === 401) return null;
    if (!response.ok) throw new Error("Unable to restore the session.");
    const { accessToken }: { accessToken?: string } = await response.json();
    if (!accessToken) throw new Error("The server did not return a session.");
    return accessToken;
  }

  //refresh cookie is single-use
  async function request() {
    return navigator.locks
      ? await navigator.locks.request("tiqora-auth-refresh", refresh)
      : refresh();
  }

  pendingRefresh = request().finally(() => {
    pendingRefresh = undefined;
  });
  return pendingRefresh;
}
