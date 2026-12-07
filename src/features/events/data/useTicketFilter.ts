import { useEffect, useState } from "react";
import { loadCatalog } from "./eventsApi";
import { eventExpiry, type Event } from "./events";
import { loadTicketOffers } from "./ordersApi";
import {
  inventoryChangeEvent,
  readInventory,
  saveInventory,
  type Inventory,
} from "./ticketInventoryCache";

const availableValue = "available";
const typeValue = (name: string) =>
  "type:" + name.trim().toLocaleLowerCase("en-GB");

async function loadInventory(
  signal: AbortSignal,
  includePast: boolean,
  progress: (offers: Inventory["offers"]) => void,
): Promise<Inventory> {
  const events = (await loadCatalog()).filter(
    (event) => includePast || eventExpiry(event) > Date.now(),
  );
  const offers: Inventory["offers"] = new Map();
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
  const [revision, setRevision] = useState(0);
  const includePast = mode !== "active";
  const [inventory, setInventory] = useState<Inventory | null>(() =>
    readInventory(includePast),
  );
  const [partial, setPartial] = useState<Inventory["offers"]>();
  const [failed, setFailed] = useState(false);
  const enabled = preload || opened || Boolean(value);

  useEffect(() => {
    function refreshInventory() {
      setInventory(null);
      setPartial(undefined);
      setRevision((current) => current + 1);
    }
    window.addEventListener(inventoryChangeEvent, refreshInventory);
    return () =>
      window.removeEventListener(inventoryChangeEvent, refreshInventory);
  }, []);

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
  }, [enabled, includePast, revision]);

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
