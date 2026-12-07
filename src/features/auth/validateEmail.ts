export const maxEmailLength = 254;

export function validateEmail(input: HTMLInputElement) {
  if (!input.value.trim()) return "Enter your email address.";
  if (input.validity.typeMismatch || input.value.length > maxEmailLength) {
    return "Enter a valid email address.";
  }
}
