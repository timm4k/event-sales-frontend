import { useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import { EventDraftEditor } from "../features/events/components/EventDraftEditor";
import type { Event } from "../features/events/data/events";
import { loadMyEvents } from "../features/events/data/eventsApi";

export function EditEventPage() {
  const { id } = useParams();
  const { accessToken, restoring } = useContext(AuthSessionContext);
  return restoring ? (
    <CatalogSubpage title="Edit event">
      <p role="status">Restoring your session…</p>
    </CatalogSubpage>
  ) : accessToken && id ? (
    <OwnedEventEditor
      key={id + accessToken}
      id={id}
      accessToken={accessToken}
    />
  ) : (
    <CatalogSubpage title="Edit event">
      <Link className="text-link" to="/events/my?auth=login">
        Log in to edit your event
      </Link>
    </CatalogSubpage>
  );
}

function OwnedEventEditor({
  id,
  accessToken,
}: {
  id: string;
  accessToken: string;
}) {
  const [event, setEvent] = useState<Event | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void loadMyEvents(accessToken, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) {
          setEvent(items.find((item) => item.id === id) ?? null);
        }
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [id, accessToken]);

  if (event) return <EventDraftEditor existing={event} />;
  return (
    <CatalogSubpage title="Edit event">
      {failed ? (
        <p role="alert">Unable to load your event.</p>
      ) : event === null ? (
        <p role="alert">This event is unavailable for editing.</p>
      ) : (
        <p role="status">Loading your event…</p>
      )}
      <Link className="text-link" to="/events/my">
        My events
      </Link>
    </CatalogSubpage>
  );
}
