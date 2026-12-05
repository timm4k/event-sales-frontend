import { Link } from "react-router";
import { EventArc } from "../features/events/components/EventArc";
import { TicketHero } from "../components/tickets/TicketHero";
import { events } from "../features/events/data/events";

const featuredTitles = [
  "Summer Music Festival",
  "Tech Conference 2026",
  "Open Air Cinema",
  "Art Exhibition Opening",
  "Food & Wine Expo",
];

const featuredEvents = featuredTitles.flatMap((title) => {
  const event = events.find((item) => item.title === title);
  return event ? [event] : [];
});

export function HomePage() {
  return (
    <>
      <TicketHero />
      <section
        className="event-section lineup-section"
        aria-labelledby="discover-title"
      >
        <div className="container section-heading">
          <h2 id="discover-title">Explore the lineup</h2>
          <Link className="text-link" to="/events">
            All events <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <EventArc events={featuredEvents} />
      </section>
    </>
  );
}
