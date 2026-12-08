import { apiHeaders, ensureApiSuccess } from "../../api/apiResponse";
import { emailVerificationClaim } from "./accountClaims";

type Credentials = { email: string; password: string };

export async function logIn(credentials: Credentials, signal: AbortSignal) {
  const fallback = "Unable to log in. Please try again.";
  const response = await fetch("/api/auth/login", {
    credentials: "same-origin",
    method: "POST",
    headers: apiHeaders(undefined, true),
    body: JSON.stringify(credentials),
    signal,
  });

  await ensureApiSuccess(response, fallback, {
    401: "Check your email and password.",
    404: "No account found with this email. Please sign up.",
  });

  const data: { accessToken?: string } = await response.json();
  if (!data.accessToken) throw new Error(fallback);
  if (emailVerificationClaim(data.accessToken) === false) {
    throw new Error("Confirm your email before logging in.");
  }
  return data.accessToken;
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
    return emailVerificationClaim(accessToken) === false ? null : accessToken;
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

async function signupRequest(
  path: string,
  body: Record<string, string>,
  fallback: string,
  signal?: AbortSignal,
) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: apiHeaders(undefined, true),
    body: JSON.stringify(body),
    signal,
  });
  await ensureApiSuccess(response, fallback);
}

export const finishSignupPath = "/finish-signup";

export function startSignup(email: string, signal: AbortSignal) {
  return signupRequest(
    "signup/start",
    {
      email,
      clientConfirmUrl: new URL(finishSignupPath, window.location.origin).href,
    },
    "Unable to send the signup link. Please try again.",
    signal,
  );
}

export function verifySignup(token: string, signal: AbortSignal) {
  return signupRequest(
    "signup/verify",
    { token },
    "This signup link could not be verified.",
    signal,
  );
}

export function completeSignup(
  token: string,
  username: string,
  password: string,
  signal: AbortSignal,
) {
  return signupRequest(
    "signup/complete",
    { token, username, password },
    "Unable to finish signing up. Please try again.",
    signal,
  );
}
