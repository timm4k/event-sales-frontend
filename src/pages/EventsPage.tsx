import { AllEventsLink } from "../features/events/components/AllEventsLink";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { CatalogEmptyState } from "../features/events/components/CatalogEmptyState";
import { CatalogIcon } from "../features/events/components/CatalogIcon";
import { EventCard } from "../features/events/components/EventCard";
import { getCachedCatalog, loadCatalog } from "../features/events/data/eventsApi";
import { isUpcoming } from "../features/events/data/eventDates";
import {
  categories,
  events,
  expiredEvents,
  type Event,
} from "../features/events/data/events";

const favoritesKey = "tiqora.favoriteEvents";

type CatalogRequest =
  | { status: "loading" | "failed" }
  | { status: "ready"; items: Event[] };

function loadFavorites(): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(favoritesKey) ?? "[]",
    );
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function EventsPage({ expiredOnly = false }: { expiredOnly?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [favorites, setFavorites] = useState(loadFavorites);
  const [catalog, setCatalog] = useState<CatalogRequest>(() => {
    const items = getCachedCatalog();
    return items ? { status: "ready", items } : { status: "loading" };
  });
  const category = searchParams.get("category") ?? "";
  const query = searchParams.get("q") ?? "";
  const favoritesOnly = !expiredOnly && searchParams.has("favorites");
  const showLiveCatalog = !expiredOnly && !favoritesOnly;

  useEffect(() => {
    if (!showLiveCatalog) return;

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
  }, [showLiveCatalog]);

  const now = Date.now();
  const source = showLiveCatalog
    ? catalog.status === "ready" ? catalog.items : []
    : expiredOnly ? expiredEvents(events) : events;
  const availableCategories = showLiveCatalog
    ? Array.from(new Set(source.map((event) => event.category)))
    : categories;
  const loading = showLiveCatalog && catalog.status === "loading";
  const showResults = !showLiveCatalog || catalog.status === "ready";
  const term = query.trim().toLocaleLowerCase("en-GB");
  const matchingEvents = source.filter(
    (event) =>
      (expiredOnly ||
        favoritesOnly ||
        isUpcoming(Date.parse(event.beginAt), now)) &&
      (!category || event.category === category) &&
      (!favoritesOnly || favorites.includes(event.id)) &&
      `${event.title} ${event.location} ${event.description} ${event.category}`
        .toLocaleLowerCase("en-GB")
        .includes(term),
  );

  const title = expiredOnly
    ? "Expired events"
    : favoritesOnly
      ? "Favorites"
      : "Explore events";
  const emptyMessage =
    favoritesOnly && !favorites.length
      ? "No saved events yet"
      : expiredOnly && !source.length
        ? "No expired events yet"
        : "No events found";
  const showBrowseLink =
    (expiredOnly && !source.length) || (favoritesOnly && !favorites.length);
  const emptyLink = showBrowseLink
    ? "/events"
    : expiredOnly
      ? "/events/expired"
      : favoritesOnly
        ? "/events?favorites=1"
        : "/events";

  function filterParams(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    return next;
  }

  function toggleFavorite(id: string) {
    const next = favorites.includes(id)
      ? favorites.filter((favorite) => favorite !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next));
    } catch {
      // Keep favorites usable in this tab when storage is unavailable.
    }
  }

  return (
    <section className="catalog catalog-browser">
      <h1
        className={`display-heading display-heading--page${expiredOnly || favoritesOnly ? " display-heading--highlight" : ""}`}
      >
        {title}
      </h1>
      <div className="catalog-subpage-nav">
        <AllEventsLink />
      </div>
      <div className="catalog-filters">
        <div className="catalog-search-field">
          <CatalogIcon name="search" />
          <input
            className="catalog-search"
            type="search"
            aria-label="Search events"
            placeholder="Search events or cities"
            value={query}
            onChange={(event) =>
              setSearchParams(filterParams("q", event.target.value), {
                replace: true,
              })
            }
          />
        </div>
        <select
          className="catalog-category"
          aria-label="Event category"
          value={category}
          onChange={(event) =>
            setSearchParams(filterParams("category", event.target.value))
          }
        >
          <option value="">All categories</option>
          {category && !availableCategories.includes(category) && (
            <option value={category}>{category}</option>
          )}
          {availableCategories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>
      {loading && <p className="catalog-results" role="status">Loading…</p>}
      {showResults && (
        <p className="catalog-results" role="status">
          {matchingEvents.length}{" "}
          {matchingEvents.length === 1 ? "event" : "events"}
        </p>
      )}
      {showResults && (matchingEvents.length > 0 ? (
        <div className="event-grid">
          {matchingEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              expired={expiredOnly}
              favorite={favorites.includes(event.id)}
              onFavorite={() => toggleFavorite(event.id)}
            />
          ))}
        </div>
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
