import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CatalogEmptyState } from "../features/events/components/CatalogEmptyState";
import {
  CatalogFilters,
  matchesCatalogEvent,
  useFilterParams,
} from "../features/events/components/CatalogFilters";
import { EventCard } from "../features/events/components/EventCard";
import {
  getCachedCatalog,
  loadCatalog,
} from "../features/events/data/eventsApi";
import {
  activeEventsByStart,
  eventExpiry,
  expiredEvents,
  type Event,
} from "../features/events/data/events";
import { useEventFavorites } from "../features/events/data/useEventFavorites";

import { TicketFilter } from "../features/events/components/TicketFilter";
import { useTicketFilter } from "../features/events/data/useTicketFilter";
import {
  CatalogPagination,
  usePagination,
} from "../features/events/components/CatalogPagination";

const eventsPerPage = 12;

type CatalogRequest =
  { status: "loading" | "failed" } | { status: "ready"; items: Event[] };

export function EventsPage({ expiredOnly = false }: { expiredOnly?: boolean }) {
  const [searchParams] = useSearchParams();
  const filters = useFilterParams();
  const { favorites, toggleFavorite } = useEventFavorites();
  const [catalog, setCatalog] = useState<CatalogRequest>(() => {
    const items = getCachedCatalog();
    return items ? { status: "ready", items } : { status: "loading" };
  });
  const favoritesOnly = !expiredOnly && searchParams.has("favorites");
  const ticketFilter = useTicketFilter(
    filters.tickets,
    expiredOnly ? "archive" : favoritesOnly ? "all" : "active",
    !expiredOnly && !favoritesOnly && catalog.status === "ready",
  );

  useEffect(() => {
    const cached = getCachedCatalog();
    if (cached) {
      setCatalog({ status: "ready", items: cached });
      return;
    }

    let subscribed = true;
    setCatalog((current) =>
      current.status === "ready" ? current : { status: "loading" },
    );
    void loadCatalog().then(
      (items) => {
        if (subscribed) setCatalog({ status: "ready", items });
      },
      (error) => {
        if (!subscribed) return;
        console.error("Could not load the event catalog", error);
        setCatalog((current) =>
          current.status === "ready" ? current : { status: "failed" },
        );
      },
    );

    return () => {
      subscribed = false;
    };
  }, []);

  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);
  const catalogItems = catalog.status === "ready" ? catalog.items : [];
  const source = expiredOnly
    ? expiredEvents(catalogItems, now)
    : favoritesOnly
      ? catalogItems.filter((event) => favorites.includes(event.id))
      : activeEventsByStart(catalogItems, now);
  const showResults =
    catalog.status === "ready" &&
    (!source.length ||
      !ticketFilter.value ||
      (!ticketFilter.loading && !ticketFilter.failed));
  const matchingEvents = source.filter(
    (event) =>
      matchesCatalogEvent(event, filters) && ticketFilter.matches(event),
  );
  const pagination = usePagination(matchingEvents.length, eventsPerPage);
  const visibleEvents = matchingEvents.slice(pagination.start, pagination.end);

  const title = expiredOnly
    ? "Expired events"
    : favoritesOnly
      ? "Favorites"
      : "Explore events";
  const emptyMessage =
    favoritesOnly && !source.length
      ? "No saved events yet"
      : expiredOnly && !source.length
        ? "No expired events yet"
        : "No events found";
  const showBrowseLink =
    (expiredOnly && !source.length) || (favoritesOnly && !source.length);
  const emptyLink = showBrowseLink
    ? "/events"
    : expiredOnly
      ? "/events/expired"
      : favoritesOnly
        ? "/events?favorites=1"
        : "/events";

  return (
    <section className="catalog catalog-browser">
      <h1
        className={`display-heading display-heading--page${expiredOnly || favoritesOnly ? " display-heading--highlight" : ""}`}
      >
        {title}
      </h1>
      {(expiredOnly || favoritesOnly) && (
        <div className="catalog-subpage-nav">
          <AllEventsLink />
        </div>
      )}
      <CatalogFilters
        filters={filters}
        eventCategories={catalogItems.map((event) => event.category)}
      >
        <TicketFilter
          filter={ticketFilter}
          onChange={(value) => filters.set("tickets", value)}
        />
      </CatalogFilters>
      {ticketFilter.value && ticketFilter.loading && (
        <p className="catalog-results" role="status">
          Checking ticket availability…
        </p>
      )}
      {ticketFilter.value &&
        (ticketFilter.failed || ticketFilter.incomplete) && (
          <p className="catalog-results" role="status">
            Some ticket availability could not be checked.
          </p>
        )}
      {catalog.status === "loading" && (
        <p className="catalog-results" role="status">
          Loading…
        </p>
      )}
      {catalog.status === "failed" && (
        <p className="catalog-results" role="alert">
          {expiredOnly
            ? "Unable to load expired events."
            : favoritesOnly
              ? "Unable to load favorites."
              : "Unable to load events."}
        </p>
      )}
      {showResults && (
        <p className="catalog-results" role="status">
          {matchingEvents.length}{" "}
          {matchingEvents.length === 1 ? "event" : "events"}
        </p>
      )}
      {showResults &&
        (matchingEvents.length > 0 ? (
          <>
            <div className="event-grid">
              {visibleEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  expired={eventExpiry(event) <= now}
                  favorite={favorites.includes(event.id)}
                  onFavorite={() => toggleFavorite(event.id)}
                />
              ))}
            </div>
            <CatalogPagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
            />
          </>
        ) : (
          <CatalogEmptyState
            title={emptyMessage}
            icon={expiredOnly ? "history" : favoritesOnly ? "heart" : "search"}
            to={emptyLink}
            actionLabel={showBrowseLink ? "Browse events" : "Clear filters"}
          />
        ))}
    </section>
  );
}
