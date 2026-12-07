import { eventApiPath } from "./eventsApi";
import { invalidateTicketInventory } from "./ticketInventoryCache";
import { apiHeaders, ensureApiSuccess } from "../../../api/apiResponse";
import { loadPagedItems, type PagedItems } from "../../../api/loadPagedItems";

export type TicketOffer = {
  id: string;
  targetEventId: string;
  code: string;
  title?: string | null;
  price: number;
  stock: number;
};

export type OrderAction = "cancel" | "refund";

export type Order = {
  id: string;
  status: "Pending" | "Paid" | "Cancelled" | "Refunded";
  purchasedAt: string | null;
  createdAt: string;
  total: number;
  items: {
    id: string;
    ticketId: string;
    eventId: string;
    ticketCode: string;
    ticketTitle?: string | null;
    priceOnAdd: number;
    quantity: number;
    lineTotal: number;
  }[];
};

const orderPrice = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const formatOrderPrice = (amount: number) => orderPrice.format(amount);

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  await ensureApiSuccess(response, "The request failed. Please try again.", {
    401: "Your session expired. Reload the page or log in again.",
    403: "Verify your email and check that you have permission for this action.",
  });
  return response.json();
}

function list<T extends { id: string }>(path: string, options: RequestInit) {
  return loadPagedItems<T>(path, (url) => request<PagedItems<T>>(url, options));
}

export function loadTicketOffers(eventId: string, signal: AbortSignal) {
  return list<TicketOffer>(`${eventApiPath(eventId)}/tickets`, { signal });
}

export function loadOrders(accessToken: string, signal: AbortSignal) {
  return list<Order>("/api/orders/my", {
    headers: apiHeaders(accessToken),
    signal,
  });
}

export async function createOrder(
  ticketId: string,
  quantity: number,
  accessToken: string,
) {
  const order = await request<Order>("/api/orders", {
    method: "POST",
    headers: apiHeaders(accessToken, true),
    body: JSON.stringify({ items: [{ ticketId, quantity }] }),
  });
  invalidateTicketInventory();
  return order;
}

export async function changeOrder(
  orderId: string,
  action: OrderAction,
  accessToken: string,
) {
  const order = await request<Order>(
    `/api/orders/${encodeURIComponent(orderId)}/${action}`,
    {
      method: "POST",
      headers: apiHeaders(accessToken),
    },
  );
  invalidateTicketInventory();
  return order;
}

export async function createTicketOffer(
  eventId: string,
  price: number,
  stock: number,
  accessToken: string,
  title: string,
) {
  const ticket = await request<TicketOffer>("/api/tickets", {
    method: "POST",
    headers: apiHeaders(accessToken, true),
    body: JSON.stringify({ targetEventId: eventId, price, stock, title }),
  });
  invalidateTicketInventory();
  return ticket;
}
