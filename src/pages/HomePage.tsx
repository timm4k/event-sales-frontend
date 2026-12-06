import { EventArc } from "../features/events/components/EventArc";
import { CatalogJump } from "../features/events/components/CatalogJump";
import { events, upcomingEvents } from "../features/events/data/events";

export function HomePage() {
  const lineup = upcomingEvents(events, 5);

  return (
    <section className="lineup-section" aria-labelledby="discover-title">
      <h1 id="discover-title" className="display-heading display-heading--page">
        Explore the lineup
      </h1>
      {lineup.length ? (
        <EventArc events={lineup} />
      ) : (
        <div className="container empty-state">
          <p>No upcoming events yet.</p>
        </div>
      )}
      <CatalogJump />
    </section>
  );
}
