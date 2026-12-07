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
    body: JSON.stringify(registering ? { ...request.credentials, clientConfirmUrl: confirmationUrl() } : request.credentials),
    signal,
  });

  if (!response.ok) {
    if (!registering && (response.status === 401 || response.status === 404)) {
      throw new Error("Check your email and password. If you just signed up, confirm your email first.");
    }
    if (registering && response.status < 500) {
      const problem: { detail?: string; errors?: string[] } | null =
        await response.json().catch(() => null);
      throw new Error(
        problem?.errors?.join(" ") ||
          problem?.detail ||
          (response.status === 409
            ? "This email or username is already in use."
            : fallback),
      );
    }
    throw new Error(fallback);
  }

  const data: { accessToken?: string; message?: string } = await response.json();
  if (registering) return { status: "confirmation-required" as const, message: data.message };
  if (!data.accessToken) throw new Error(fallback);
  return { status: "authenticated" as const, accessToken: data.accessToken };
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

function confirmationUrl() {
  return new URL("/confirm-email", window.location.origin).href;
}

async function emailRequest(path: string, body: Record<string, string>, fallback: string, signal?: AbortSignal) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const problem: { detail?: string; errors?: string[] } | null = await response.json().catch(() => null);
    throw new Error(response.status < 500 ? problem?.errors?.join(" ") || problem?.detail || fallback : fallback);
  }
}

export function confirmEmail(userId: string, token: string) {
  return emailRequest("confirm-email", { userId, token }, "Unable to confirm your email. Request a new link.");
}

export function resendConfirmation(email: string, signal?: AbortSignal) {
  return emailRequest("resend-confirmation-email", { email, clientConfirmUrl: confirmationUrl() },
    "Unable to resend the confirmation email. Try again.", signal);
}
