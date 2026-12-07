import { apiErrorMessage } from "../api/apiResponse";
import { TicketDialog } from "../components/controls/TicketDialog";
import {
  CatalogFilters,
  matchesSearch,
  useFilterParams,
} from "../features/events/components/CatalogFilters";
import { useContext, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { authSearchParams } from "../features/auth/authLocation";
import { CatalogEmptyState } from "../features/events/components/CatalogEmptyState";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import { readBookingContact } from "../features/events/data/bookingContact";
import { eventPath, type Event } from "../features/events/data/events";
import { loadCatalog } from "../features/events/data/eventsApi";
import {
  changeOrder,
  formatOrderPrice,
  loadOrders,
  loadTicketOffers,
  type Order,
  type OrderAction,
} from "../features/events/data/ordersApi";

const orderDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Kyiv",
});

const statusLabels: Record<Order["status"], string> = {
  Pending: "Reserved",
  Paid: "Paid",
  Cancelled: "Cancelled",
  Refunded: "Refunded",
};

const actionLabels: Record<OrderAction, string> = {
  cancel: "Cancel order",
  refund: "Refund order",
};

export function MyTicketsPage() {
  const { accessToken, restoring } = useContext(AuthSessionContext);
  const [params] = useSearchParams();
  const filters = useFilterParams();

  return (
    <CatalogSubpage title="My tickets">
      <CatalogFilters
        filters={filters}
        searchLabel="Search tickets"
        placeholder="Search events or tickets"
      >
        <select
          className="catalog-category"
          aria-label="Order status"
          value={filters.tickets}
          onChange={(event) => filters.set("tickets", event.target.value)}
        >
          <option value="">All statuses</option>
          {Object.entries(statusLabels).map(([status, label]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </select>
      </CatalogFilters>
      {restoring ? (
        <p role="status">Restoring your session…</p>
      ) : accessToken ? (
        <OrderHistory
          key={accessToken}
          accessToken={accessToken}
          filters={filters}
        />
      ) : (
        <CatalogEmptyState
          title="Log in to see your tickets"
          icon="ticket"
          to={`?${authSearchParams(params, "login")}`}
          actionLabel="Log in"
        />
      )}
    </CatalogSubpage>
  );
}

function OrderHistory({
  accessToken,
  filters,
}: {
  accessToken: string;
  filters: ReturnType<typeof useFilterParams>;
}) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [eventInfo, setEventInfo] = useState<Map<string, Event>>(
    () => new Map(),
  );
  const [ticketTitles, setTicketTitles] = useState<Map<string, string>>(
    () => new Map(),
  );
  const [error, setError] = useState("");
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const busy = useRef(false);
  const [confirmation, setConfirmation] = useState<{
    order: Order;
    action: keyof typeof actionLabels;
  } | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void loadOrders(accessToken, controller.signal).then(
      (items) => {
        if (controller.signal.aborted) return;
        setOrders(items);
        if (!items.length) return;
        const eventIds = [
          ...new Set(
            items.flatMap((order) =>
              order.items
                .filter((item) => !item.ticketTitle?.trim())
                .map((item) => item.eventId),
            ),
          ),
        ];
        void (async () => {
          const titles = new Map<string, string>();
          for (
            let offset = 0;
            offset < eventIds.length && !controller.signal.aborted;
            offset += 4
          ) {
            const results = await Promise.allSettled(
              eventIds
                .slice(offset, offset + 4)
                .map((eventId) => loadTicketOffers(eventId, controller.signal)),
            );
            for (const result of results) {
              if (result.status !== "fulfilled") continue;
              for (const offer of result.value) {
                if (offer.title?.trim())
                  titles.set(offer.id, offer.title.trim());
              }
            }
          }
          if (!controller.signal.aborted) setTicketTitles(titles);
        })();
        void loadCatalog().then(
          (events) => {
            if (!controller.signal.aborted) {
              setEventInfo(new Map(events.map((event) => [event.id, event])));
            }
          },
          () => {},
        );
      },
      (failure) => {
        if (!controller.signal.aborted)
          setError(apiErrorMessage(failure, "Unable to load your orders."));
      },
    );
    return () => controller.abort();
  }, [accessToken]);

  async function updateOrder(order: Order, action: OrderAction) {
    if (busy.current) return;
    busy.current = true;
    setBusyOrder(order.id);
    setActionError("");
    try {
      const updated = await changeOrder(order.id, action, accessToken);
      setOrders(
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)) ??
          null,
      );
      setConfirmation(null);
    } catch (failure) {
      setActionError(
        apiErrorMessage(
          failure,
          "Couldn’t confirm the change. Reload My tickets to check the order status.",
        ),
      );
    } finally {
      busy.current = false;
      setBusyOrder(null);
    }
  }

  const ticketLabel = (item: Order["items"][number]) =>
    item.ticketTitle?.trim() || ticketTitles.get(item.ticketId) || "Ticket";

  const matching = orders?.filter(
    (order) =>
      (!filters.tickets || order.status === filters.tickets) &&
      order.items.some((item) => {
        const event = eventInfo.get(item.eventId);
        return (
          (!filters.category || event?.category === filters.category) &&
          matchesSearch(
            filters.query,
            event?.title,
            event?.location,
            ticketLabel(item),
            item.ticketCode,
            order.id,
          )
        );
      }),
  );

  return (
    <>
      {error && (
        <p className="order-error" role="alert">
          {error}
        </p>
      )}
      {!orders && !error && <p role="status">Loading your orders…</p>}
      {orders?.length === 0 && (
        <CatalogEmptyState
          title="No tickets yet"
          description="Tickets you reserve and buy will appear here."
          icon="ticket"
        />
      )}
      {!!orders?.length && !matching?.length && (
        <CatalogEmptyState
          title="No tickets match your filters"
          icon="ticket"
          to="/my-tickets"
          actionLabel="Clear filters"
        />
      )}
      {!!matching?.length && (
        <div className="orders-list">
          {matching.map((order) => {
            const contact = readBookingContact(order.id);
            return (
              <article key={order.id} className="workspace-panel order-panel">
                <header className="order-heading">
                  <h2 className="display-heading">Order</h2>
                  <strong className="order-status" role="status">
                    {statusLabels[order.status]}
                  </strong>
                </header>
                <p>
                  Created{" "}
                  <time dateTime={order.createdAt}>
                    {orderDate.format(new Date(order.createdAt))}
                  </time>
                </p>
                {order.purchasedAt && (
                  <p>
                    Paid{" "}
                    <time dateTime={order.purchasedAt}>
                      {orderDate.format(new Date(order.purchasedAt))}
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
                        <Link
                          className="text-link"
                          to={eventPath(item.eventId)}
                        >
                          {eventInfo.get(item.eventId)?.title ??
                            "Event details"}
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
                        onClick={() => {
                          setActionError("");
                          setConfirmation({ order, action: "cancel" });
                        }}
                      >
                        {actionLabels.cancel}
                      </button>
                    </div>
                  )}
                  {order.status === "Paid" && (
                    <button
                      type="button"
                      className="workspace-secondary-button"
                      disabled={Boolean(busyOrder)}
                      onClick={() => {
                        setActionError("");
                        setConfirmation({ order, action: "refund" });
                      }}
                    >
                      {actionLabels.refund}
                    </button>
                  )}
                  {busyOrder === order.id && (
                    <small role="status">Updating order…</small>
                  )}
                </footer>
                {order.status === "Pending" && (
                  <small className="order-note">
                    Pay at the venue by card or cash.
                  </small>
                )}
              </article>
            );
          })}
        </div>
      )}
      {confirmation && (
        <TicketDialog
          compact
          busy={Boolean(busyOrder)}
          titleId="order-confirm-title"
          focusTarget="#keep-order"
          onClose={() => setConfirmation(null)}
        >
          <div className="ticket-confirm-content">
            <h2 id="order-confirm-title" className="display-heading">
              {actionLabels[confirmation.action]}?
            </h2>
            <p>
              {confirmation.action === "cancel"
                ? "This releases your reservation and returns the tickets to availability."
                : "This marks the order as refunded. If you paid at the venue, arrange the money return with the organizer."}
            </p>
            {actionError && (
              <p className="ticket-confirm-error" role="alert">
                {actionError}
              </p>
            )}
            <div className="ticket-confirm-actions">
              <button
                type="button"
                id="keep-order"
                className="workspace-secondary-button"
                disabled={Boolean(busyOrder)}
                onClick={() => setConfirmation(null)}
              >
                Keep order
              </button>
              <button
                type="button"
                className="primary-link"
                disabled={Boolean(busyOrder)}
                onClick={() =>
                  void updateOrder(confirmation.order, confirmation.action)
                }
              >
                {busyOrder ? "Updating…" : actionLabels[confirmation.action]}
              </button>
            </div>
          </div>
        </TicketDialog>
      )}
    </>
  );
}
