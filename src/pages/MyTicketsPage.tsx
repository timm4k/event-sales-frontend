import { useContext, useState } from "react";
import { useSearchParams } from "react-router";
import { apiErrorMessage } from "../api/apiResponse";
import { TicketDialog } from "../components/controls/TicketDialog";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { authSearchParams } from "../features/auth/authLocation";
import { CatalogEmptyState } from "../features/events/components/CatalogEmptyState";
import {
  CatalogFilters,
  matchesSearch,
  useFilterParams,
} from "../features/events/components/CatalogFilters";
import {
  CatalogPagination,
  usePagination,
} from "../features/events/components/CatalogPagination";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import {
  OrderCard,
  orderActionLabels,
  orderStatusLabels,
} from "../features/events/components/OrderCard";
import type { Order, OrderAction } from "../features/events/data/ordersApi";
import { useOrderHistory } from "../features/events/data/useOrderHistory";

const ordersPerPage = 10;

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
          {Object.entries(orderStatusLabels).map(([status, label]) => (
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
  const { orders, eventInfo, error, busyOrder, ticketLabel, updateOrder } =
    useOrderHistory(accessToken);
  const [confirmation, setConfirmation] = useState<{
    order: Order;
    action: OrderAction;
  } | null>(null);
  const [actionError, setActionError] = useState("");

  async function confirmOrderAction(order: Order, action: OrderAction) {
    setActionError("");
    try {
      const updated = await updateOrder(order, action);
      if (updated) setConfirmation(null);
    } catch (failure) {
      setActionError(
        apiErrorMessage(
          failure,
          "Couldn’t confirm the change. Reload My tickets to check the order status.",
        ),
      );
    }
  }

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
  const pagination = usePagination(matching?.length ?? 0, ordersPerPage);
  const visibleOrders = matching?.slice(pagination.start, pagination.end);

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
      {!!visibleOrders?.length && (
        <>
          <div className="orders-list">
            {visibleOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                eventInfo={eventInfo}
                ticketLabel={ticketLabel}
                busyOrder={busyOrder}
                onAction={(targetOrder, action) => {
                  setActionError("");
                  setConfirmation({ order: targetOrder, action });
                }}
              />
            ))}
          </div>
          <CatalogPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={pagination.setPage}
          />
        </>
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
              {orderActionLabels[confirmation.action]}?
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
                  void confirmOrderAction(
                    confirmation.order,
                    confirmation.action,
                  )
                }
              >
                {busyOrder
                  ? "Updating…"
                  : orderActionLabels[confirmation.action]}
              </button>
            </div>
          </div>
        </TicketDialog>
      )}
    </>
  );
}
