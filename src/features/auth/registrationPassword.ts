const minimumPasswordLength = 8;
export const passwordHint =
  "Use at least 8 characters, an uppercase letter, a number and a special character.";

export function registrationPasswordError(password: string) {
  if (password.length < minimumPasswordLength)
    return `Use at least ${minimumPasswordLength} characters.`;
  const missing = [
    !/[A-Z]/.test(password) && "an uppercase letter (A–Z)",
    !/[0-9]/.test(password) && "a number (0–9)",
    !/[^A-Za-z0-9\s]/.test(password) && "a special character, such as ! or #",
  ].filter(Boolean);
  return missing.length ? `Include ${missing.join(", ")}.` : undefined;
}
