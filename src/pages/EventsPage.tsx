import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CatalogDock, type DockPanel } from "../features/events/components/CatalogDock";
import { EventCard } from "../features/events/components/EventCard";
import { categories, events } from "../features/events/data/events";

const favoritesKey = "tiqora.favoriteEvents";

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

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [favorites, setFavorites] = useState(loadFavorites);
  const [panel, setPanel] = useState<DockPanel | null>(null);
  const category = searchParams.get("category") ?? "";
  const query = searchParams.get("q") ?? "";
  const favoritesOnly = searchParams.has("favorites");
  const term = query.trim().toLocaleLowerCase("en-GB");
  const matchingEvents = events.filter(
    (event) =>
      (!category || event.category === category) &&
      (!favoritesOnly || favorites.includes(event.id)) &&
      `${event.title} ${event.location} ${event.description} ${event.category}`
        .toLocaleLowerCase("en-GB")
        .includes(term),
  );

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
    localStorage.setItem(favoritesKey, JSON.stringify(next));
  }

  return (
    <section className="catalog">
      <h1>Explore events</h1>
      <div className="catalog-toolbar">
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
        <select
          className="catalog-category depth-filter"
          aria-label="Event category"
          value={category}
          onChange={(event) =>
            setSearchParams(filterParams("category", event.target.value))
          }
        >
          <option value="">All categories</option>
          {category && !categories.includes(category) && (
            <option value={category}>{category}</option>
          )}
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <CatalogDock
          favoritesOnly={favoritesOnly}
          panel={panel}
          onFavorites={() => {
            setPanel(null);
            setSearchParams(
              filterParams("favorites", favoritesOnly ? "" : "1"),
            );
          }}
          onPanel={(next) => setPanel(panel === next ? null : next)}
        />
      </div>
      {matchingEvents.length > 0 ? (
        <div className="event-grid">
          {matchingEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              favorite={favorites.includes(event.id)}
              onFavorite={() => toggleFavorite(event.id)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>
            {favoritesOnly && !favorites.length
              ? "No saved events yet"
              : "No events found"}
          </h2>
          <Link className="text-link" to="/events">
            Clear filters
          </Link>
        </div>
      )}
    </section>
  );
}
