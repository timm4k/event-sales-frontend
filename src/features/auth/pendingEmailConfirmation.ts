import { accountId, emailVerificationClaim } from "./accountClaims";

const prefix = "tiqora.pending-confirmation.";
const pending = new Set<string>();

function isPending(userId: string) {
  try {
    return (
      pending.has(userId) || localStorage.getItem(prefix + userId) !== null
    );
  } catch {
    return pending.has(userId);
  }
}

export function rememberPendingEmail(userId: string) {
  if (!userId) return;
  try {
    localStorage.setItem(prefix + userId, "1");
    pending.delete(userId);
  } catch {
    pending.add(userId);
  }
}

export function completePendingEmail(userId: string) {
  pending.delete(userId);
  try {
    localStorage.removeItem(prefix + userId);
  } catch {
    // current tab can still complete confirmation
  }
}

export function requiresEmailConfirmation(token: string) {
  const verified = emailVerificationClaim(token);
  const userId = accountId(token);
  if (verified === true && userId) completePendingEmail(userId);
  return (
    verified === false ||
    (verified !== true && Boolean(userId && isPending(userId)))
  );
}
