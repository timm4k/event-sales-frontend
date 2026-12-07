import { useEffect, useState } from "react";
import { loadCatalog } from "./eventsApi";
import { eventExpiry, type Event } from "./events";
import { loadTicketOffers, type TicketOffer } from "./ordersApi";

const availableValue = "available";
const typeValue = (name: string) =>
  "type:" + name.trim().toLocaleLowerCase("en-GB");

type OfferSummary = Pick<TicketOffer, "title" | "stock">;
type Inventory = {
  offers: Map<string, OfferSummary[]>;
  incomplete: boolean;
};

const cacheLifetime = 60_000;
const cacheKey = (includePast: boolean) =>
  `tiqora.ticketInventory.${includePast ? "all" : "active"}`;

function readInventory(includePast: boolean): Inventory | null {
  try {
    const cached = JSON.parse(
      sessionStorage.getItem(cacheKey(includePast)) ?? "null",
    );
    if (cached && Date.now() - cached.savedAt < cacheLifetime) {
      return { offers: new Map(cached.offers), incomplete: false };
    }
  } catch {
    // fetch fresh availability if browser storage cannot be read
  }
  return null;
}

function saveInventory(includePast: boolean, inventory: Inventory) {
  try {
    sessionStorage.setItem(
      cacheKey(includePast),
      JSON.stringify({
        savedAt: Date.now(),
        offers: [...inventory.offers],
      }),
    );
  } catch {
    // filtering still works with inventory in memory
  }
}

async function loadInventory(
  signal: AbortSignal,
  includePast: boolean,
  progress: (offers: Inventory["offers"]) => void,
): Promise<Inventory> {
  const events = (await loadCatalog()).filter(
    (event) => includePast || eventExpiry(event) > Date.now(),
  );
  const offers = new Map<string, OfferSummary[]>();
  let incomplete = false;

  for (let offset = 0; offset < events.length && !signal.aborted; offset += 8) {
    await Promise.all(
      events.slice(offset, offset + 8).map(async (event) => {
        try {
          const tickets = await loadTicketOffers(event.id, signal);
          offers.set(
            event.id,
            tickets.map(({ title, stock }) => ({ title, stock })),
          );
        } catch {
          if (!signal.aborted) incomplete = true;
        }
      }),
    );
    if (!signal.aborted) progress(new Map(offers));
  }

  return { offers, incomplete };
}

export function useTicketFilter(
  value: string,
  mode: "active" | "archive" | "all" = "active",
  preload = false,
) {
  const [opened, setOpened] = useState(false);
  const includePast = mode !== "active";
  const [inventory, setInventory] = useState<Inventory | null>(() =>
    readInventory(includePast),
  );
  const [partial, setPartial] = useState<Inventory["offers"]>();
  const [failed, setFailed] = useState(false);
  const enabled = preload || opened || Boolean(value);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setInventory(readInventory(includePast));
    setPartial(undefined);
    setFailed(false);
    void loadInventory(controller.signal, includePast, setPartial).then(
      (result) => {
        if (controller.signal.aborted) return;
        if (!result.incomplete) saveInventory(includePast, result);
        setInventory(result);
        setPartial(undefined);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [enabled, includePast]);

  const types = new Map<string, string>();
  for (const offers of (inventory?.offers ?? partial)?.values() ?? []) {
    for (const offer of offers) {
      const name = offer.title?.trim();
      if (name && (mode !== "active" || offer.stock > 0))
        types.set(typeValue(name), name);
    }
  }

  return {
    value,
    open: () => setOpened(true),
    options: [
      ...(mode === "archive"
        ? []
        : [{ value: availableValue, label: "Available tickets" }]),
      ...Array.from(types, ([key, label]) => ({ value: key, label })).sort(
        (a, b) => a.label.localeCompare(b.label),
      ),
    ],
    loading: enabled && !inventory && !failed,
    failed,
    incomplete: inventory?.incomplete ?? false,
    matches: (event: Event) =>
      !value ||
      (inventory?.offers.get(event.id) ?? []).some((offer) =>
        value === availableValue
          ? eventExpiry(event) > Date.now() && offer.stock > 0
          : (mode !== "active" || offer.stock > 0) &&
            offer.title &&
            typeValue(offer.title) === value,
      ),
  };
}
