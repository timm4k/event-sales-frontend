import "../../../styles/events/event-ticket.css";
import { FoilSurface } from "../../../effects/FoilSurface";
import { CatalogIcon } from "./CatalogIcon";
import { Link } from "react-router";
import { EventArtwork } from "./EventArtwork";
import { formatEventDate } from "../data/eventDates";
import { eventPath, type Event } from "../data/events";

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
    <article className="event-card event-card--ticket">
      <Link
        className="event-card-link"
        to={eventPath(event.id)}
        aria-label={event.title}
      >
        <div className="card-cover">
          <EventArtwork
            event={event}
            fallback={
              <div
                className="event-poster-stock"
                data-category={event.category}
                aria-hidden="true"
              >
                <FoilSurface canvasEnabled={false} />
              </div>
            }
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
