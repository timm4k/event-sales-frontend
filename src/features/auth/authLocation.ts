export type AuthMode = "login" | "register";

export function readAuthMode(params: URLSearchParams): AuthMode | undefined {
  const mode = params.get("auth");
  return mode === "login" || mode === "register" ? mode : undefined;
}

export function authSearchParams(current: URLSearchParams, mode?: AuthMode) {
  const next = new URLSearchParams(current);
  if (mode) next.set("auth", mode);
  else next.delete("auth");
  return next;
}
