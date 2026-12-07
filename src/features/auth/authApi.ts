import { apiUrl } from "../../api/apiUrl";

type Credentials = { email: string; password: string };

type AuthRequest =
  | { mode: "login"; credentials: Credentials }
  | { mode: "register"; credentials: Credentials & { username: string } };

export async function authenticate(request: AuthRequest, signal: AbortSignal) {
  const registering = request.mode === "register";
  const fallback = registering
    ? "Unable to create an account. Please try again."
    : "Unable to log in. Please try again.";

  const response = await fetch(apiUrl(`/api/auth/${request.mode}`), {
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
          (response.status === 409 ? "This email or username is already in use." : fallback),
      );
    }
    throw new Error(fallback);
  }

  const { accessToken }: { accessToken?: string } = await response.json();
  if (!accessToken) throw new Error(fallback);
  return accessToken;
}
