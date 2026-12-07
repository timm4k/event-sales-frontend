import {
  CatalogFilters,
  matchesSearch,
  useFilterParams,
} from "../features/events/components/CatalogFilters";
import { TicketFilter } from "../features/events/components/TicketFilter";
import { useTicketFilter } from "../features/events/data/useTicketFilter";
import { TicketOfferForm } from "../features/events/components/TicketOfferForm";
import { eventExpiry, eventPath } from "../features/events/data/events";
import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import { EventCard } from "../features/events/components/EventCard";
import {
  deleteEvent,
  EventRequestError,
  loadMyEvents,
} from "../features/events/data/eventsApi";
import type { Event } from "../features/events/data/events";

function eventActionError(error: unknown, fallback: string) {
  if (error instanceof EventRequestError) {
    if (error.status === 401)
      return "Your session expired. Log in again to continue.";
    if (error.status === 403) return "Verify your email and check that this event belongs to your account.";
    if (error.status === 404) return "This event is no longer available.";
  }
  return fallback;
}

export function MyEventsPage() {
  const { accessToken, restoring } = useContext(AuthSessionContext);

  const filters = useFilterParams();
  const ticketFilter = useTicketFilter(filters.tickets, "all");

  return (
    <CatalogSubpage title="My events">
      <CatalogFilters filters={filters}>
        <TicketFilter
          filter={ticketFilter}
          onChange={(value) => filters.set("tickets", value)}
        />
      </CatalogFilters>
      {restoring ? (
        <p role="status">Restoring your session…</p>
      ) : accessToken ? (
        <OwnedEvents
          key={accessToken}
          accessToken={accessToken}
          filters={filters}
          ticketFilter={ticketFilter}
        />
      ) : (
        <div className="workspace-panel workspace-ticket-content">
          <h2 className="display-heading">Log in to see your events</h2>
          <Link className="text-link" to="?auth=login">
            Log in
          </Link>
        </div>
      )}
    </CatalogSubpage>
  );
}

function OwnedEvents({
  accessToken,
  filters,
  ticketFilter,
}: {
  accessToken: string;
  filters: ReturnType<typeof useFilterParams>;
  ticketFilter: ReturnType<typeof useTicketFilter>;
}) {
  const [items, setItems] = useState<Event[] | null>(null);
  const [selected, setSelected] = useState<Event | null>(null);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void loadMyEvents(accessToken, controller.signal).then(
      (events) => {
        if (!controller.signal.aborted) setItems(events);
      },
      (error) => {
        if (!controller.signal.aborted) {
          setLoadError(eventActionError(error, "Unable to load your events."));
        }
      },
    );
    return () => controller.abort();
  }, [accessToken]);

  function askToDelete(event: Event) {
    setDeleteError("");
    setNotice("");
    setSelected(event);
    dialog.current?.showModal();
  }

  function dismiss() {
    if (deletingRef.current) return;
    dialog.current?.close();
    setSelected(null);
  }

  async function confirmDelete() {
    if (
      !selected ||
      deletingRef.current ||
      !items?.some((event) => event.id === selected.id)
    )
      return;

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteEvent(selected.id, accessToken);
      setItems(
        (events) => events?.filter((event) => event.id !== selected.id) ?? null,
      );
      setNotice(`“${selected.title}” was deleted.`);
      dialog.current?.close();
      setSelected(null);
    } catch (error) {
      setDeleteError(
        eventActionError(
          error,
          "Unable to delete this event. Please try again.",
        ),
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  const matching = items?.filter(
    (event) =>
      ticketFilter.matches(event) &&
      (!filters.category || event.category === filters.category) &&
      matchesSearch(
        filters.query,
        event.title,
        event.location,
        event.description,
      ),
  );

  return (
    <>
      {loadError ? (
        <div className="workspace-panel workspace-ticket-content">
          <p role="alert">{loadError}</p>
          <Link className="text-link" to="?auth=login">
            Log in
          </Link>
        </div>
      ) : items === null ? (
        <p role="status">Loading…</p>
      ) : items.length > 0 && ticketFilter.value && ticketFilter.loading ? (
        <p role="status">Checking ticket availability…</p>
      ) : items.length > 0 && ticketFilter.value && ticketFilter.failed ? (
        <p role="alert">Unable to check ticket availability.</p>
      ) : matching?.length ? (
        <div className="event-grid">
          {matching.map((event) => (
            <div className="owned-event" key={event.id}>
              <EventCard event={event} />
              <Link className="primary-link" to={eventPath(event.id) + "/edit"}>
                Edit event
              </Link>
              <button
                className="event-delete-button"
                type="button"
                aria-label={`Delete ${event.title}`}
                onClick={() => askToDelete(event)}
              >
                Delete event
              </button>
              {eventExpiry(event) > Date.now() && (
                <TicketOfferForm eventId={event.id} accessToken={accessToken} />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="workspace-panel workspace-ticket-content">
          <h2 className="display-heading">
            {items.length ? "No events match your filters" : "No events yet"}
          </h2>
          <Link
            className="text-link"
            to={items.length ? "/events/my" : "/events/new"}
          >
            {items.length ? "Clear filters" : "Add event"}
          </Link>
        </div>
      )}
      {notice && (
        <p className="my-events-notice" role="status">
          {notice}
        </p>
      )}
      <dialog
        ref={dialog}
        className="event-delete-dialog workspace-panel"
        aria-labelledby="event-delete-title"
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
      >
        <h2 id="event-delete-title" className="display-heading">
          Delete event?
        </h2>
        <p>This will remove “{selected?.title}” and its tickets from Tiqora.</p>
        {deleteError && (
          <p className="event-delete-error" role="alert">
            {deleteError}
          </p>
        )}
        <div className="event-delete-actions">
          <button
            className="workspace-secondary-button"
            type="button"
            autoFocus
            disabled={deleting}
            onClick={dismiss}
          >
            Cancel
          </button>
          <button
            className="event-delete-button"
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
          >
            {deleting ? "Deleting…" : "Delete event"}
          </button>
        </div>
      </dialog>
    </>
  );
}
