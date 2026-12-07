import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import { EventCard } from "../features/events/components/EventCard";
import { deleteEvent, EventRequestError, loadMyEvents } from "../features/events/data/eventsApi";
import type { Event } from "../features/events/data/events";

function eventActionError(error: unknown, fallback: string) {
  if (error instanceof EventRequestError) {
    if (error.status === 401) return "Your session expired. Log in again to continue.";
    if (error.status === 403) return "Only the owner can delete this event.";
    if (error.status === 404) return "This event is no longer available.";
  }
  return fallback;
}

export function MyEventsPage() {
  const { accessToken } = useContext(AuthSessionContext);

  return (
    <CatalogSubpage title="My events">
      {accessToken ? (
        <OwnedEvents key={accessToken} accessToken={accessToken} />
      ) : (
        <div className="workspace-panel workspace-ticket-content">
          <h2 className="display-heading">Log in to see your events</h2>
          <Link className="text-link" to="?auth=login">Log in</Link>
        </div>
      )}
    </CatalogSubpage>
  );
}

function OwnedEvents({ accessToken }: { accessToken: string }) {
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
    if (!selected || deletingRef.current || !items?.some((event) => event.id === selected.id)) return;

    deletingRef.current = true;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteEvent(selected.id, accessToken);
      setItems((events) => events?.filter((event) => event.id !== selected.id) ?? null);
      setNotice(`“${selected.title}” was deleted.`);
      dialog.current?.close();
      setSelected(null);
    } catch (error) {
      setDeleteError(eventActionError(error, "Unable to delete this event. Please try again."));
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return (
    <>
      {loadError ? (
        <div className="workspace-panel workspace-ticket-content">
          <p role="alert">{loadError}</p>
          <Link className="text-link" to="?auth=login">Log in</Link>
        </div>
      ) : items === null ? (
        <p role="status">Loading…</p>
      ) : items.length > 0 ? (
        <div className="event-grid">
          {items.map((event) => (
            <div className="owned-event" key={event.id}>
              <EventCard event={event} />
              <button
                className="event-delete-button"
                type="button"
                aria-label={`Delete ${event.title}`}
                onClick={() => askToDelete(event)}
              >
                Delete event
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="workspace-panel workspace-ticket-content">
          <h2 className="display-heading">No events yet</h2>
          <Link className="text-link" to="/events/new">Add event</Link>
        </div>
      )}
      {notice && <p className="my-events-notice" role="status">{notice}</p>}
      <dialog
        ref={dialog}
        className="event-delete-dialog workspace-panel"
        aria-labelledby="event-delete-title"
        onCancel={(event) => {
          event.preventDefault();
          dismiss();
        }}
      >
        <h2 id="event-delete-title" className="display-heading">Delete event?</h2>
        <p>This will remove “{selected?.title}” and its tickets from Tiqora.</p>
        {deleteError && <p className="event-delete-error" role="alert">{deleteError}</p>}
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
