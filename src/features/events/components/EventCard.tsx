import { CatalogIcon } from "./CatalogIcon";
import { Link } from "react-router";
import { EventArtwork } from "./EventArtwork";
import { formatEventDate } from "../data/eventDates";
import { eventPath, type Event } from "../data/events";

export function EventCard({
  event,
  favorite,
  expired = false,
  onFavorite,
}: {
  event: Event;
  favorite?: boolean;
  expired?: boolean;
  onFavorite?: () => void;
}) {
  return (
    <article
      className={`event-card event-card--ticket${expired ? " event-card--expired" : ""}`}
    >
      <Link
        className="event-card-link event-ticket-face"
        to={eventPath(event.id)}
        aria-label={event.title}
      >
        <div className="card-cover">
          <EventArtwork
            category={event.category}
            imageSrc={event.image?.thumb ?? event.imageUrl}
            reflective
          />
        </div>
        <div className="card-content">
          <div className="event-ticket-meta">
            <time dateTime={event.beginAt}>
              {formatEventDate(event.beginAt)}
            </time>
            <span>{event.category}</span>
          </div>
          <h2 className="display-heading">{event.title}</h2>
          <div className="event-ticket-footer">
            <p>{event.location}</p>
            <span className="card-arrow" aria-hidden="true">
              ↗
            </span>
          </div>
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
