export type BookingContact = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
};
const contactKey = (id: string) => "tiqora.booking." + id;

export function saveBookingContact(orderId: string, contact: BookingContact) {
  try {
    sessionStorage.setItem(contactKey(orderId), JSON.stringify(contact));
  } catch {
    // reservation remains valid if browser storage unavailable
  }
}

export function readBookingContact(orderId: string): BookingContact | null {
  try {
    return JSON.parse(sessionStorage.getItem(contactKey(orderId)) ?? "null");
  } catch {
    return null;
  }
}
