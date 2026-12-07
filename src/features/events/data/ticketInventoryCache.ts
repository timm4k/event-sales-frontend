import type { TicketOffer } from "./ordersApi";

type OfferSummary = Pick<TicketOffer, "title" | "stock">;
export type Inventory = {
  offers: Map<string, OfferSummary[]>;
  incomplete: boolean;
};

const cacheLifetime = 60_000;
const cacheKey = (includePast: boolean) =>
  `tiqora.ticketInventory.${includePast ? "all" : "active"}`;

export function readInventory(includePast: boolean): Inventory | null {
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

export function saveInventory(includePast: boolean, inventory: Inventory) {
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

export const inventoryChangeEvent = "tiqora:ticket-inventory-changed";

export function invalidateTicketInventory() {
  try {
    for (const includePast of [false, true]) {
      sessionStorage.removeItem(cacheKey(includePast));
    }
  } catch {
    // refresh in-memory inventory even if browser storage unavailable
  }
  window.dispatchEvent(new Event(inventoryChangeEvent));
}
