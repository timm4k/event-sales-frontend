import { Link } from "react-router";
import { EventArc } from "../features/events/components/EventArc";
import { TicketHero } from "../components/tickets/TicketHero";
import { events, upcomingEvents } from "../features/events/data/events";

export function HomePage() {
  const lineup = upcomingEvents(events, 5);

  return (
    <>
      <TicketHero />
      <section
        className="event-section lineup-section"
        aria-labelledby="discover-title"
      >
        <div className="container section-heading">
          <h2
            id="discover-title"
            className="display-heading display-heading--page"
          >
            Explore the lineup
          </h2>
          <Link className="text-link" to="/events">
            All events <span aria-hidden="true">↗</span>
          </Link>
        </div>
        {lineup.length ? (
          <EventArc events={lineup} />
        ) : (
          <div className="container empty-state">
            <p>No upcoming events yet.</p>
          </div>
        )}
      </section>
    </>
  );
}
