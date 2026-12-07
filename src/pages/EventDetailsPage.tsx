import { useEffect, useState } from "react";
import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { EventDetailTicket } from "../features/events/components/EventDetailTicket";
import { useParams } from "react-router";
import { EventArtwork } from "../features/events/components/EventArtwork";
import { formatEventDate } from "../features/events/data/eventDates";
import type { Event } from "../features/events/data/events";
import { loadEventDetails } from "../features/events/data/eventsApi";

type DetailsRequest =
  | { status: "loading" | "missing" | "failed" }
  | { status: "ready"; event: Event };

export function EventDetailsPage() {
  const { id } = useParams();

  return (
    <section className="event-detail">
      <AllEventsLink />
      {id ? (
        <EventDetails key={id} id={id} />
      ) : (
        <div className="empty-state">
          <h1>Event not found</h1>
        </div>
      )}
    </section>
  );
}

function EventDetails({ id }: { id: string }) {
  const [request, setRequest] = useState<DetailsRequest>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    void loadEventDetails(id, controller.signal).then(
      (event) => {
        if (controller.signal.aborted) return;
        setRequest(event ? { status: "ready", event } : { status: "missing" });
      },
      (error) => {
        if (controller.signal.aborted) return;
        console.error("Could not load event details", error);
        setRequest({ status: "failed" });
      },
    );

    return () => controller.abort();
  }, [id]);

  if (request.status !== "ready") {
    if (request.status === "loading") return <p role="status">Loading…</p>;

    return (
      <div className="empty-state">
        <h1>
          {request.status === "missing"
            ? "Event not found"
            : "Unable to load event details"}
        </h1>
      </div>
    );
  }

  const { event } = request;

  return (
    <>
      <div className="detail-cover">
        <EventArtwork
          category={event.category}
          imageSrc={event.image?.lg ?? event.imageUrl}
          eager
          fallback={<EventDetailTicket title={event.title} />}
        />
      </div>
      <div className="detail-content">
        <div className="detail-description">
          <span className="category-tag">{event.category}</span>
          <h1>{event.title}</h1>
          <h2>About the event</h2>
          <p>{event.description}</p>
        </div>
        <aside className="event-facts" aria-label="Event information">
          <dl>
            <div>
              <dt>Date and time</dt>
              <dd>
                <time dateTime={event.beginAt}>
                  {formatEventDate(event.beginAt)}
                </time>
              </dd>
            </div>
            {event.endAt && (
              <div>
                <dt>Ends</dt>
                <dd>
                  <time dateTime={event.endAt}>
                    {formatEventDate(event.endAt)}
                  </time>
                </dd>
              </div>
            )}
            <div>
              <dt>Location</dt>
              <dd>{event.location}</dd>
            </div>
            {event.organizers.length > 0 && (
              <div>
                <dt>Organizers</dt>
                <dd>
                  <ul>
                    {event.organizers.map((organizer) => (
                      <li key={organizer}>{organizer}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </>
  );
}
