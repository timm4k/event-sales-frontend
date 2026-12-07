import { FoilSurface } from "../effects/FoilSurface";
import { useEffect, useState } from "react";
import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { EventDetailTicket } from "../features/events/components/EventDetailTicket";
import { useParams } from "react-router";
import { CatalogIcon } from "../features/events/components/CatalogIcon";
import { EventArtwork } from "../features/events/components/EventArtwork";
import { formatEventDate } from "../features/events/data/eventDates";
import { formatOrderPrice } from "../features/events/data/ordersApi";
import { EventTicketOrder } from "../features/events/components/EventTicketOrder";
import { useTicketOffers } from "../features/events/data/useTicketOffers";
import { eventExpiry, type Event } from "../features/events/data/events";
import { loadEventDetails } from "../features/events/data/eventsApi";
import { useEventFavorites } from "../features/events/data/useEventFavorites";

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
  const { favorites, toggleFavorite } = useEventFavorites();
  const [justSaved, setJustSaved] = useState(false);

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

  const ticketData = useTicketOffers(
    request.status === "ready" ? request.event.id : undefined,
  );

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
  const favorite = favorites.includes(event.id);
  const image = event.image?.lg ?? event.imageUrl;
  const dateLabel = formatEventDate(event.beginAt);
  const prices = ticketData.offers?.map((offer) => offer.price) ?? [];
  const minimum = Math.min(...prices);
  const price = prices.length
    ? `${minimum !== Math.max(...prices) ? "From " : ""}${minimum === 0 ? "Free" : formatOrderPrice(minimum)}`
    : ticketData.loadError
      ? "Unavailable"
      : ticketData.offers
        ? "No tickets listed"
        : "Loading…";

  return (
    <>
      <article
        className="detail-article workspace-panel"
        aria-labelledby="event-title"
      >
        <header
          className={
            image ? "detail-cover detail-cover--photo" : "detail-cover"
          }
        >
          <EventArtwork category={event.category} imageSrc={image} eager />
          <div className="detail-masthead">
            <span className="category-tag">{event.category}</span>
            <button
              className="detail-favorite"
              type="button"
              aria-label="Favorite event"
              aria-pressed={favorite}
              data-just-saved={justSaved && favorite ? "" : undefined}
              onClick={() => {
                setJustSaved(!favorite);
                toggleFavorite(event.id);
              }}
            >
              <CatalogIcon name="heart" />
            </button>
          </div>
          <div className="detail-intro">
            <h1 id="event-title" className="display-heading">
              {event.title}
            </h1>
          </div>
          {!image && (
            <EventDetailTicket date={dateLabel} location={event.location} />
          )}
        </header>
        <div className="detail-content">
          <section
            className="detail-description"
            aria-labelledby="event-about-title"
          >
            <FoilSurface
              className="detail-description-foil"
              canvasEnabled={false}
            />
            <h2 id="event-about-title" className="display-heading">
              About the event
            </h2>
            {event.description
              .trim()
              .split(/\n\s*\n/)
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
          </section>
          <aside className="event-facts" aria-labelledby="event-facts-title">
            <div className="event-facts-heading">
              <span className="workspace-emblem">
                <CatalogIcon name="calendar" />
              </span>
              <h2 id="event-facts-title" className="display-heading">
                Event information
              </h2>
            </div>
            <dl>
              <div>
                <dt>Ticket price</dt>
                <dd>{price}</dd>
              </div>
              <div>
                <dt>Date and time</dt>
                <dd>
                  <time dateTime={event.beginAt}>{dateLabel}</time>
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
            <p className="event-facts-timezone">Kyiv time (Europe/Kyiv)</p>
          </aside>
        </div>
      </article>
      <EventTicketOrder
        key={event.id}
        {...ticketData}
        expired={eventExpiry(event) <= Date.now()}
      />
    </>
  );
}
