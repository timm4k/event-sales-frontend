import { useEffect, useRef, useState } from "react";
import { apiErrorMessage } from "../../../api/apiResponse";
import type { Event } from "./events";
import { loadCatalog } from "./eventsApi";
import {
  changeOrder,
  loadOrders,
  loadTicketOffers,
  type Order,
  type OrderAction,
} from "./ordersApi";

export function useOrderHistory(accessToken: string) {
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
                if (offer.title?.trim()) {
                  titles.set(offer.id, offer.title.trim());
                }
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
        if (!controller.signal.aborted) {
          setError(apiErrorMessage(failure, "Unable to load your orders."));
        }
      },
    );
    return () => controller.abort();
  }, [accessToken]);

  async function updateOrder(order: Order, action: OrderAction) {
    if (busy.current) return false;
    busy.current = true;
    setBusyOrder(order.id);
    try {
      const updated = await changeOrder(order.id, action, accessToken);
      setOrders(
        (current) =>
          current?.map((item) => (item.id === updated.id ? updated : item)) ??
          null,
      );
      return true;
    } finally {
      busy.current = false;
      setBusyOrder(null);
    }
  }

  const ticketLabel = (item: Order["items"][number]) =>
    item.ticketTitle?.trim() || ticketTitles.get(item.ticketId) || "Ticket";

  return {
    orders,
    eventInfo,
    error,
    busyOrder,
    ticketLabel,
    updateOrder,
  };
}
