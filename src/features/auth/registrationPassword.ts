export const passwordRules = [
  {
    id: "length",
    label: "At least 8 characters",
    test: (password: string) => password.length >= 8,
  },
  {
    id: "digit",
    label: "At least one digit",
    test: (password: string) => /[0-9]/.test(password),
  },
  {
    id: "case",
    label: "Upper and lower case letters",
    test: (password: string) =>
      /[A-Z]/.test(password) && /[a-z]/.test(password),
  },
  {
    id: "special",
    label: "At least one special character",
    test: (password: string) => /[^A-Za-z0-9\s]/.test(password),
  },
] as const;

export function registrationPasswordError(password: string) {
  const unmet = passwordRules.find((rule) => !rule.test(password));
  return unmet
    ? `Password must include: ${unmet.label.toLowerCase()}.`
    : undefined;
}
