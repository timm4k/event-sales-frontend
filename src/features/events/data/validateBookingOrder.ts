import { validateEmail } from "../../auth/validateEmail";
import type { BookingContact } from "./bookingContact";

const namePattern = /^[\p{L}\p{M}]+(?:[ .’'ʼ-][\p{L}\p{M}]+)*$/u;

export function validateBookingOrder(
  form: HTMLFormElement,
  quantity: string,
  maxStock: number,
):
  | { field: string; message: string; booking?: undefined }
  | {
      booking: { count: number; contact: BookingContact };
      field?: undefined;
      message?: undefined;
    } {
  const count = Number(quantity);
  if (!Number.isSafeInteger(count) || count < 1 || count > maxStock) {
    return {
      field: "quantity",
      message: `Choose a quantity between 1 and ${maxStock}.`,
    };
  }

  const data = new FormData(form);
  const firstName = String(data.get("firstName") ?? "").trim();
  const lastName = String(data.get("lastName") ?? "").trim();
  const phone = String(data.get("phone") ?? "").trim();

  if (!namePattern.test(firstName) || firstName.length > 80) {
    return { field: "firstName", message: "Enter a valid first name." };
  }
  if (!namePattern.test(lastName) || lastName.length > 80) {
    return { field: "lastName", message: "Enter a valid last name." };
  }
  if (
    !/^\+?[\d(). -]+$/.test(phone) ||
    !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))
  ) {
    return {
      field: "phone",
      message: "Enter a valid phone number with 7 to 15 digits.",
    };
  }

  const emailInput = form.elements.namedItem("email") as HTMLInputElement;
  const emailError = validateEmail(emailInput);
  if (emailError) {
    return { field: "email", message: emailError };
  }

  return {
    booking: {
      count,
      contact: {
        firstName,
        lastName,
        phone,
        email: emailInput.value.trim(),
      },
    },
  };
}
