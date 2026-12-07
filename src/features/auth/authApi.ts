import { apiHeaders, ensureApiSuccess } from "../../api/apiResponse";
import { accountId } from "./accountClaims";
import {
  rememberPendingEmail,
  requiresEmailConfirmation,
} from "./pendingEmailConfirmation";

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
    credentials: registering ? "omit" : "same-origin",
    method: "POST",
    headers: apiHeaders(undefined, true),
    body: JSON.stringify(
      registering
        ? { ...request.credentials, clientConfirmUrl: confirmationUrl() }
        : request.credentials,
    ),
    signal,
  });

  const invalidLogin =
    "Check your email and password. If you just signed up, confirm your email first.";
  await ensureApiSuccess(
    response,
    fallback,
    registering
      ? { 409: "This email or username is already in use." }
      : { 401: invalidLogin, 404: invalidLogin },
  );

  const data: { accessToken?: string; userId?: string; message?: string } =
    await response.json();
  if (registering) {
    const userId =
      data.userId || (data.accessToken ? accountId(data.accessToken) : "");
    rememberPendingEmail(userId);
    return { status: "confirmation-required" as const };
  }
  if (!data.accessToken) throw new Error(fallback);
  if (requiresEmailConfirmation(data.accessToken))
    throw new Error("Confirm your email before logging in.");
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
    return requiresEmailConfirmation(accessToken) ? null : accessToken;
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

async function emailRequest(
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

export function confirmEmail(userId: string, token: string) {
  return emailRequest(
    "confirm-email",
    { userId, token },
    "Unable to confirm your email. Request a new link.",
  );
}

export function resendConfirmation(email: string, signal?: AbortSignal) {
  return emailRequest(
    "resend-confirmation-email",
    { email, clientConfirmUrl: confirmationUrl() },
    "Unable to resend the confirmation email. Try again.",
    signal,
  );
}

export const emailFirstSignup =
  import.meta.env.VITE_EMAIL_FIRST_SIGNUP === "true";
export const finishSignupPath = "/finish-signup";

export function startSignup(email: string, signal: AbortSignal) {
  return emailRequest(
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
  return emailRequest(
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
  return emailRequest(
    "signup/complete",
    { token, username, password },
    "Unable to finish signing up. Please try again.",
    signal,
  );
}
