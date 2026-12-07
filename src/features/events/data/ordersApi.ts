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

class OrderRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  if (response.ok) return response.json();

  if (response.status === 401) {
    throw new OrderRequestError(
      401,
      "Your session expired. Reload the page or log in again.",
    );
  }
  const problem: { detail?: string; errors?: string[] } | null =
    response.status < 500 ? await response.json().catch(() => null) : null;
  throw new OrderRequestError(
    response.status,
    problem?.errors?.join(" ") ||
      problem?.detail ||
      (response.status === 403 ? "Confirm your email before changing tickets or orders." : "The request failed. Please try again."),
  );
}

function list<T extends { id: string }>(path: string, options: RequestInit) {
  return loadPagedItems<T>((page, pageSize) =>
    request<PagedItems<T>>(
      `${path}?page=${page}&pageSize=${pageSize}`,
      options,
    ),
  );
}

export function loadTicketOffers(eventId: string, signal: AbortSignal) {
  return list<TicketOffer>(
    `/api/events/${encodeURIComponent(eventId)}/tickets`,
    { signal },
  );
}

export function loadOrders(accessToken: string, signal: AbortSignal) {
  return list<Order>("/api/orders/my", {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal,
  });
}

export function createOrder(
  ticketId: string,
  quantity: number,
  accessToken: string,
) {
  return request<Order>("/api/orders", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ items: [{ ticketId, quantity }] }),
  });
}

export function changeOrder(
  orderId: string,
  action: OrderAction,
  accessToken: string,
) {
  return request<Order>(
    `/api/orders/${encodeURIComponent(orderId)}/${action}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );
}

export function orderError(error: unknown, fallback: string) {
  return error instanceof OrderRequestError && error.status < 500
    ? error.message
    : fallback;
}

export function createTicketOffer(
  eventId: string,
  price: number,
  stock: number,
  accessToken: string,
  title: string,
) {
  return request<TicketOffer>("/api/tickets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ targetEventId: eventId, price, stock, title }),
  });
}
