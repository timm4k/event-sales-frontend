import { useEffect, useState } from "react";
import { FoilSurface } from "../effects/FoilSurface";
import { EventArc } from "../features/events/components/EventArc";
import { CatalogJump } from "../features/events/components/CatalogJump";
import type { Event } from "../features/events/data/events";
import { loadUpcomingEvents } from "../features/events/data/eventsApi";

const lineupSize = 5;

export function HomePage() {
  const [lineup, setLineup] = useState<Event[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void loadUpcomingEvents(lineupSize, controller.signal).then(
      (events) => {
        if (!controller.signal.aborted) setLineup(events);
      },
      (error) => {
        if (controller.signal.aborted) return;
        console.error("Could not load upcoming events", error);
        setFailed(true);
      },
    );
    return () => controller.abort();
  }, []);

  return (
    <section className="lineup-section" aria-labelledby="discover-title">
      <FoilSurface className="lineup-foil" />
      <h1
        id="discover-title"
        className="display-heading display-heading--page display-heading--highlight"
      >
        Explore the lineup
      </h1>
      {lineup?.length ? (
        <EventArc events={lineup} />
      ) : !lineup && !failed ? (
        <p className="lineup-loading" role="status">
          Loading…
        </p>
      ) : (
        <div className="container empty-state" role="status">
          <p>
            {failed
              ? "Unable to load upcoming events."
              : "No upcoming events yet."}
          </p>
        </div>
      )}
      <CatalogJump />
    </section>
  );
}
