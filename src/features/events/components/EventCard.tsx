import { CatalogIcon } from "./CatalogIcon";
import { Link } from "react-router";
import { EventArtwork } from "./EventArtwork";
import { eventPath, formatEventDate, type Event } from "../data/events";

export function EventCard({
  event,
  favorite,
  onFavorite,
}: {
  event: Event;
  favorite?: boolean;
  onFavorite?: () => void;
}) {
  return (
    <article className="event-card">
      <Link
        className="event-card-link"
        to={eventPath(event.id)}
        aria-label={event.title}
      >
        <div className="card-cover">
          <EventArtwork event={event} />
          <span className="category-tag">{event.category}</span>
        </div>
        <div className="card-content">
          <time dateTime={event.beginAt}>{formatEventDate(event.beginAt)}</time>
          <h3>{event.title}</h3>
          <p>{event.location}</p>
          <span className="card-arrow" aria-hidden="true">
            ↗
          </span>
        </div>
      </Link>
      {onFavorite && (
        <button
          className="card-favorite"
          type="button"
          aria-pressed={favorite}
          aria-label={
            favorite
              ? `Remove ${event.title} from favorites`
              : `Save ${event.title} to favorites`
          }
          onClick={onFavorite}
        >
          <CatalogIcon name="heart" />
        </button>
      )}
    </article>
  );
}
