import { Link } from "react-router";
import { CatalogIcon } from "../features/events/components/CatalogIcon";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";

export function MyTicketsPage() {
  return (
    <CatalogSubpage title="My tickets">
      <div className="workspace-panel workspace-ticket">
        <div className="workspace-ticket-content">
          <h2 className="display-heading">No tickets yet</h2>
          <p>Tickets you buy will appear here.</p>
          <Link className="primary-link" to="/events">
            Browse events <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className="workspace-ticket-stub" aria-hidden="true">
          <span className="workspace-emblem">
            <CatalogIcon name="ticket" />
          </span>
        </div>
      </div>
    </CatalogSubpage>
  );
}
