import { FoilSurface } from "../../../effects/FoilSurface";
import { CatalogIcon } from "./CatalogIcon";
import { EventArtwork } from "./EventArtwork";
import { validDateTime } from "../data/eventDates";
import type { EventDraft } from "../data/eventDraft";

const previewDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});

export function EventDraftPreview({ draft }: { draft: EventDraft }) {
  const date = draft.beginAt.trim();
  const dateTime = validDateTime(date) ? date.replace(" ", "T") : "";
  const organizers = draft.organizers
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);

  return (
    <aside className="draft-preview" aria-labelledby="draft-preview-title">
      <div className="draft-preview-heading">
        <h2 id="draft-preview-title" className="display-heading">
          Preview
        </h2>
        <span className="draft-preview-emblem" aria-hidden="true">
          <CatalogIcon name="ticket" />
        </span>
      </div>
      <div className="draft-preview-stage">
        <article className="event-card event-card--ticket draft-preview-card">
          <div className="event-ticket-face">
            <div className="card-cover">
              <EventArtwork category={draft.category} imageSrc={draft.photo} />
              {draft.category && (
                <span className="category-tag">{draft.category}</span>
              )}
            </div>
            <div className="card-content draft-preview-copy">
              <FoilSurface />
              <div className="draft-preview-summary">
                {dateTime ? (
                  <time dateTime={dateTime}>
                    {previewDate.format(new Date(dateTime + "Z"))}
                  </time>
                ) : (
                  <p>Date and time</p>
                )}
                <h3 className="display-heading">
                  {draft.title.trim() || "Event name"}
                </h3>
                <p>{draft.location.trim() || "Location"}</p>
              </div>
              <div className="draft-preview-details">
                <h4 className="display-heading">About the event</h4>
                <p>
                  {draft.description.trim() ||
                    "Your event description will appear here."}
                </p>
                {organizers.length > 0 && (
                  <>
                    <h4 className="display-heading">Organizers</h4>
                    <p>{organizers.join(", ")}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </article>
      </div>
    </aside>
  );
}
