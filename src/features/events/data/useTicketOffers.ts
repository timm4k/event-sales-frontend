import { useEffect, useState } from "react";
import { apiErrorMessage } from "../../../api/apiResponse";
import { loadTicketOffers, type TicketOffer } from "./ordersApi";

export function useTicketOffers(eventId: string | undefined) {
  const [offers, setOffers] = useState<TicketOffer[] | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();
    void loadTicketOffers(eventId, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setOffers(items);
      },
      (failure) => {
        if (!controller.signal.aborted) {
          setLoadError(apiErrorMessage(failure, "Unable to load tickets."));
        }
      },
    );
    return () => controller.abort();
  }, [eventId]);

  return { offers, loadError };
}
