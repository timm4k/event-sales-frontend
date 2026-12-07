import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { EventDetailTicket } from "../features/events/components/EventDetailTicket";
import { useParams } from "react-router";
import { EventArtwork } from "../features/events/components/EventArtwork";
import { formatEventDate } from "../features/events/data/eventDates";
import { events } from "../features/events/data/events";

export function EventDetailsPage() {
  const { id } = useParams();
  const event = events.find((item) => item.id === id);

  return (
    <section className="event-detail">
      <AllEventsLink />
      {event ? (
        <>
          <div className="detail-cover">
            <EventArtwork
              category={event.category}
              imageSrc={event.imageUrl}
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
      ) : (
        <div className="empty-state">
          <h1>Event not found</h1>
        </div>
      )}
    </section>
  );
}
