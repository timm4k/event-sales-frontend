export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function errorMessages(value: unknown): string[] {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  return Array.isArray(value)
    ? value.flatMap((entry) =>
        typeof entry === "string" ? errorMessages(entry) : [],
      )
    : [];
}

export async function ensureApiSuccess(
  response: Response,
  fallback: string,
  statusMessages: Partial<Record<number, string>> = {},
) {
  if (response.ok) return;
  const statusMessage = statusMessages[response.status];
  if (statusMessage || response.status >= 500) {
    throw new ApiRequestError(response.status, statusMessage ?? fallback);
  }

  const problem: unknown = await response.json().catch(() => null);
  if (!problem || typeof problem !== "object") {
    throw new ApiRequestError(response.status, fallback);
  }

  const { errors, detail } = problem as { errors?: unknown; detail?: unknown };
  const messages =
    errors && typeof errors === "object" && !Array.isArray(errors)
      ? Object.values(errors).flatMap(errorMessages)
      : errorMessages(errors);
  const message = [...new Set(messages)].join(" ") || errorMessages(detail)[0];
  throw new ApiRequestError(response.status, message || fallback);
}

export function apiErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiRequestError && error.status < 500
    ? error.message
    : fallback;
}

export function apiHeaders(accessToken?: string, json = false) {
  const headers = new Headers();
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (json) headers.set("Content-Type", "application/json");
  return headers;
}
