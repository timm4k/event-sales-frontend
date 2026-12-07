function readClaims(token: string): Record<string, unknown> {
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(encoded), (character) =>
      character.charCodeAt(0),
    );
    return JSON.parse(new TextDecoder().decode(bytes)) ?? {};
  } catch {
    return {};
  }
}

export function accountId(token: string) {
  const claims = readClaims(token);
  const id =
    claims.sub ??
    claims.nameid ??
    claims[
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier"
    ];
  return typeof id === "string" ? id : "";
}

export function emailVerificationClaim(token: string) {
  const claims = readClaims(token);
  const verified = claims.email_verified ?? claims.emailConfirmed;
  if (verified === true || verified === "true") return true;
  if (verified === false || verified === "false") return false;
  return undefined;
}
