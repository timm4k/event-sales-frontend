import { CatalogEmptyState } from "../features/events/components/CatalogEmptyState";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";

export function MyTicketsPage() {
  return (
    <CatalogSubpage title="My tickets">
      <CatalogEmptyState
        title="No tickets yet"
        description="Tickets you buy will appear here."
        icon="ticket"
      />
    </CatalogSubpage>
  );
}
