import { Link } from "react-router";
import { readBookingContact } from "../data/bookingContact";
import { formatOrderDate } from "../data/eventDates";
import { eventPath, type Event } from "../data/events";
import {
  formatOrderPrice,
  type Order,
  type OrderAction,
} from "../data/ordersApi";

export const orderStatusLabels: Record<Order["status"], string> = {
  Pending: "Reserved",
  Paid: "Paid",
  Cancelled: "Cancelled",
  Refunded: "Refunded",
};

export const orderActionLabels: Record<OrderAction, string> = {
  cancel: "Cancel order",
  refund: "Refund order",
};

export function OrderCard({
  order,
  eventInfo,
  ticketLabel,
  busyOrder,
  onAction,
}: {
  order: Order;
  eventInfo: ReadonlyMap<string, Event>;
  ticketLabel: (item: Order["items"][number]) => string;
  busyOrder: string | null;
  onAction: (order: Order, action: OrderAction) => void;
}) {
  const contact = readBookingContact(order.id);

  return (
    <article className="workspace-panel order-panel">
      <header className="order-heading">
        <h2 className="display-heading">Order</h2>
        <strong className="order-status" role="status">
          {orderStatusLabels[order.status]}
        </strong>
      </header>
      <p>
        Created{" "}
        <time dateTime={order.createdAt}>
          {formatOrderDate(order.createdAt)}
        </time>
      </p>
      {order.purchasedAt && (
        <p>
          Paid{" "}
          <time dateTime={order.purchasedAt}>
            {formatOrderDate(order.purchasedAt)}
          </time>
        </p>
      )}
      {contact && (
        <p>
          {contact.firstName} {contact.lastName} · {contact.email} ·{" "}
          {contact.phone}
        </p>
      )}
      <ul className="order-lines">
        {order.items.map((item) => (
          <li key={item.id}>
            <div>
              <Link className="text-link" to={eventPath(item.eventId)}>
                {eventInfo.get(item.eventId)?.title ?? "Event details"}
              </Link>
              <p>
                {ticketLabel(item)} · {item.quantity} ×{" "}
                {formatOrderPrice(item.priceOnAdd)}
              </p>
            </div>
            <strong>{formatOrderPrice(item.lineTotal)}</strong>
          </li>
        ))}
      </ul>
      <footer className="order-footer">
        <strong>Total {formatOrderPrice(order.total)}</strong>
        {order.status === "Pending" && (
          <div className="order-actions">
            <button
              type="button"
              className="workspace-secondary-button"
              disabled={Boolean(busyOrder)}
              onClick={() => onAction(order, "cancel")}
            >
              {orderActionLabels.cancel}
            </button>
          </div>
        )}
        {order.status === "Paid" && (
          <button
            type="button"
            className="workspace-secondary-button"
            disabled={Boolean(busyOrder)}
            onClick={() => onAction(order, "refund")}
          >
            {orderActionLabels.refund}
          </button>
        )}
        {busyOrder === order.id && <small role="status">Updating order…</small>}
      </footer>
      {order.status === "Pending" && (
        <small className="order-note">Pay at the venue by card or cash.</small>
      )}
    </article>
  );
}
