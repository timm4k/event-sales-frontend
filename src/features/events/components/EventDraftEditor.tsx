import { useContext, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AuthSessionContext } from "../../auth/AuthSessionContext";
import { authSearchParams } from "../../auth/authLocation";
import { kyivMinute } from "../data/eventDates";
import {
  loadEventDraft,
  saveEventDraft,
  type EventDraft,
} from "../data/eventDraft";
import { categories, eventPath, type Event } from "../data/events";
import {
  eventToDraft,
  publishNewEvent,
  updateExistingEvent,
} from "../data/saveEvent";
import {
  eventFieldLimits,
  validateEventDraft,
} from "../data/validateEventDraft";
import { validateTicketOffer } from "../data/validateTicketOffer";
import { CatalogIcon } from "./CatalogIcon";
import { CatalogSubpage } from "./CatalogSubpage";
import { EventDatePicker } from "./EventDatePicker";
import { EventDraftPreview } from "./EventDraftPreview";
import { EventPhotoField } from "./EventPhotoField";
import { EventTicketDraftFields } from "./EventTicketDraftFields";

type DraftNotice =
  { status: "saved"; revision: number } | { status: "failed"; message: string };

export function EventDraftEditor({ existing }: { existing?: Event }) {
  const [original] = useState(() => (existing ? eventToDraft(existing) : null));
  const [draft, setDraft] = useState(() => original ?? loadEventDraft());
  const [notice, setNotice] = useState<DraftNotice | null>(null);
  const [validation, setValidation] = useState<{
    fields: string[];
    message: string;
  } | null>(null);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const { accessToken, restoring } = useContext(AuthSessionContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [publishing, setPublishing] = useState(false);
  const publishInProgress = useRef(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const ticketError = validation?.fields.some(
    (field) => field === "tickets" || field.startsWith("ticket-"),
  )
    ? validation.message
    : undefined;

  function updateDraft(
    field: Exclude<keyof EventDraft, "tickets">,
    value: string,
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
    setNotice(null);
    setValidation(null);
  }

  async function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (restoring || readingPhoto || publishInProgress.current || publishedId)
      return;

    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const isPublish =
      submitter instanceof HTMLButtonElement && submitter.value === "publish";
    const action = existing
      ? "save this event"
      : isPublish
        ? "publish this event"
        : "save this draft";
    const {
      draft: next,
      beginAt,
      endAt,
      invalidFields,
      details,
    } = validateEventDraft(
      draft,
      isPublish || Boolean(existing),
      original?.beginAt,
    );

    if (invalidFields.length) {
      setNotice(null);
      setValidation({
        fields: invalidFields,
        message: `Can’t ${action}.\n${details}`,
      });
      const firstField =
        invalidFields[0] === "beginAt"
          ? form.querySelector("#draft-date")
          : form.elements.namedItem(invalidFields[0]);
      if (firstField instanceof HTMLElement) firstField.focus();
      return;
    }

    if (isPublish) {
      if (!existing && !next.tickets.length) {
        setNotice(null);
        setValidation({
          fields: ["tickets"],
          message: "Add at least one ticket type before publishing.",
        });
        const addTicket = form.elements.namedItem("tickets");
        if (addTicket instanceof HTMLButtonElement) addTicket.focus();
        return;
      }
      const offers = [];
      for (const [index, ticket] of (existing ? [] : next.tickets).entries()) {
        const result = validateTicketOffer(ticket);
        if (!result.offer) {
          const name = `ticket-${ticket.id}-${result.field}`;
          setNotice(null);
          setValidation({
            fields: [name],
            message: `Ticket type ${index + 1}. ${result.message}`,
          });
          const input = form.elements.namedItem(name);
          if (input instanceof HTMLElement) input.focus();
          return;
        }
        offers.push(result.offer);
      }
      setNotice(null);
      if (!accessToken) {
        setSearchParams(authSearchParams(searchParams, "login"), {
          replace: true,
        });
        return;
      }
      if (!beginAt) return;

      publishInProgress.current = true;
      setPublishing(true);
      setValidation(null);
      try {
        if (existing && original) {
          await updateExistingEvent({
            existing,
            original,
            next,
            beginAt,
            endAt,
            accessToken,
          });
          navigate("/events/my");
          return;
        }
        const { missing } = await publishNewEvent({
          next,
          beginAt,
          endAt,
          offers,
          accessToken,
          onCreated: setPublishedId,
        });
        if (missing.length) {
          setValidation({
            fields: [],
            message: `Event published.\n${missing.join("\n")}`,
          });
        } else {
          navigate("/events/my");
        }
      } catch (error) {
        setValidation({
          fields: [],
          message:
            error instanceof Error &&
            !(error instanceof TypeError || error instanceof SyntaxError)
              ? error.message
              : existing
                ? "Unable to save this event."
                : "Unable to publish this event. Please try again.",
        });
      } finally {
        publishInProgress.current = false;
        setPublishing(false);
      }
      return;
    }

    setValidation(null);
    try {
      saveEventDraft(next);
      setDraft(next);
      setNotice((previous) => ({
        status: "saved",
        revision: previous?.status === "saved" ? previous.revision + 1 : 0,
      }));
    } catch {
      setNotice({
        status: "failed",
        message:
          "Couldn’t save your draft. Check browser storage or choose a smaller photo.",
      });
    }
  }

  return (
    <CatalogSubpage title={existing ? "Edit event" : "Add event"}>
      <div className="workspace-panel workspace-draft">
        <form className="workspace-form" noValidate onSubmit={submitEvent}>
          <section
            className="draft-fields"
            aria-labelledby="draft-fields-title"
          >
            <header className="draft-form-heading workspace-field-wide">
              <h2 id="draft-fields-title" className="display-heading">
                Event details
              </h2>
              <p>
                {existing
                  ? "Update the details shown on your event page."
                  : "Drafts are saved on this device."}
              </p>
            </header>
            <label className="workspace-field workspace-field-wide">
              <span>
                Event name <span aria-hidden="true">*</span>
              </span>
              <input
                name="title"
                aria-invalid={validation?.fields.includes("title") || undefined}
                value={draft.title}
                required
                maxLength={eventFieldLimits.title}
                onChange={(event) => updateDraft("title", event.target.value)}
              />
            </label>
            <label className="workspace-field">
              <span id="draft-category-label">
                Category <span aria-hidden="true">*</span>
              </span>
              <select
                className="catalog-category"
                aria-labelledby="draft-category-label"
                aria-required="true"
                name="category"
                aria-invalid={
                  validation?.fields.includes("category") || undefined
                }
                value={draft.category}
                onChange={(event) =>
                  updateDraft("category", event.target.value)
                }
              >
                <option value="">Select a category</option>
                {[
                  ...new Set([
                    ...categories,
                    ...(existing ? [existing.category] : []),
                  ]),
                ].map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <EventDatePicker
              start={draft.beginAt}
              end={draft.endAt}
              min={kyivMinute()}
              invalid={validation?.fields.includes("beginAt")}
              onChange={(field, value) => updateDraft(field, value)}
            />
            <label className="workspace-field">
              <span>
                Location <span aria-hidden="true">*</span>
              </span>
              <input
                name="location"
                aria-invalid={
                  validation?.fields.includes("location") || undefined
                }
                value={draft.location}
                required
                maxLength={eventFieldLimits.location}
                onChange={(event) =>
                  updateDraft("location", event.target.value)
                }
              />
            </label>
            <div className="workspace-field">
              <label htmlFor="draft-organizers">Organizers</label>
              <input
                id="draft-organizers"
                value={draft.organizers}
                maxLength={eventFieldLimits.organizers}
                aria-describedby="draft-organizers-hint"
                onChange={(event) =>
                  updateDraft("organizers", event.target.value)
                }
              />
              <small id="draft-organizers-hint">
                Separate multiple names with commas.
              </small>
            </div>
          </section>
          {!existing && (
            <EventTicketDraftFields
              tickets={draft.tickets}
              error={ticketError}
              invalidFields={validation?.fields ?? []}
              disabled={publishing || Boolean(publishedId)}
              onChange={(tickets) => {
                setDraft((current) => ({ ...current, tickets }));
                setNotice(null);
                setValidation(null);
              }}
            />
          )}
          <section
            className="draft-fields"
            aria-labelledby="draft-listing-title"
          >
            <h3
              id="draft-listing-title"
              className="draft-section-title workspace-field-wide"
            >
              Event listing
            </h3>
            <div className="workspace-field workspace-field-wide">
              <label htmlFor="draft-description">
                Description <span aria-hidden="true">*</span>
              </label>
              <textarea
                id="draft-description"
                name="description"
                aria-invalid={
                  validation?.fields.includes("description") || undefined
                }
                rows={4}
                value={draft.description}
                required
                maxLength={eventFieldLimits.description}
                onChange={(event) =>
                  updateDraft("description", event.target.value)
                }
              />
            </div>
            <EventPhotoField
              photo={draft.photo}
              reading={readingPhoto}
              onReadingChange={setReadingPhoto}
              onChange={(photo) => updateDraft("photo", photo)}
            />
          </section>
          <div className="workspace-actions workspace-field-wide">
            {existing ? (
              <Link className="text-link" to="/events/my">
                Cancel
              </Link>
            ) : (
              <button
                className="workspace-secondary-button"
                type="submit"
                value="draft"
                disabled={
                  restoring ||
                  readingPhoto ||
                  publishing ||
                  Boolean(publishedId)
                }
              >
                Save draft
              </button>
            )}
            <button
              className="primary-link"
              type="submit"
              value="publish"
              disabled={
                restoring || readingPhoto || publishing || Boolean(publishedId)
              }
            >
              {existing
                ? publishing
                  ? "Saving…"
                  : "Save changes"
                : publishing
                  ? "Publishing…"
                  : "Publish event"}
            </button>
            {publishedId && !publishing && (
              <>
                <Link className="text-link" to={eventPath(publishedId)}>
                  View event
                </Link>
                <Link className="text-link" to="/events/my">
                  My events
                </Link>
              </>
            )}
            {validation && !ticketError && (
              <p className="workspace-field-wide" role="alert">
                {validation.message}
              </p>
            )}
            <div className="draft-save-feedback" role="status">
              {notice?.status === "saved" && (
                <span key={notice.revision} className="draft-save-stamp">
                  <CatalogIcon name="ticket" />
                  Draft saved
                </span>
              )}
              {notice?.status === "failed" && <p>{notice.message}</p>}
            </div>
          </div>
        </form>
        <EventDraftPreview draft={draft} />
      </div>
    </CatalogSubpage>
  );
}
