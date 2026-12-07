import { apiErrorMessage } from "../api/apiResponse";
import { validateTicketOffer } from "../features/events/data/validateTicketOffer";
import { EventTicketDraftFields } from "../features/events/components/EventTicketDraftFields";
import { createTicketOffer } from "../features/events/data/ordersApi";
import { EventDatePicker } from "../features/events/components/EventDatePicker";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { authSearchParams } from "../features/auth/authLocation";
import { EventDraftPreview } from "../features/events/components/EventDraftPreview";
import { CatalogIcon } from "../features/events/components/CatalogIcon";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import {
  clearLocalEventDraft,
  loadEventDraft,
  parseOrganizers,
  saveEventDraft,
  type EventDraft,
} from "../features/events/data/eventDraft";
import { kyivMinute } from "../features/events/data/eventDates";
import {
  eventFieldLimits,
  validateEventDraft,
} from "../features/events/data/validateEventDraft";
import {
  categories,
  eventPath,
  type Event,
} from "../features/events/data/events";
import {
  createEvent,
  loadMyEvents,
  removeEventImage,
  updateEvent,
  updateEventOrganizers,
  uploadEventImage,
} from "../features/events/data/eventsApi";

const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const photoLimit = 2 * 1024 * 1024;

type DraftNotice =
  | { status: "saved"; revision: number }
  | { status: "failed"; message: string };

export function AddEventPage() {
  return <EventDraftEditor />;
}

export function EditEventPage() {
  const { id } = useParams();
  const { accessToken, restoring } = useContext(AuthSessionContext);
  return restoring ? (
    <CatalogSubpage title="Edit event">
      <p role="status">Restoring your session…</p>
    </CatalogSubpage>
  ) : accessToken && id ? (
    <OwnedEventEditor
      key={id + accessToken}
      id={id}
      accessToken={accessToken}
    />
  ) : (
    <CatalogSubpage title="Edit event">
      <Link className="text-link" to="/events/my?auth=login">
        Log in to edit your event
      </Link>
    </CatalogSubpage>
  );
}

function OwnedEventEditor({
  id,
  accessToken,
}: {
  id: string;
  accessToken: string;
}) {
  const [event, setEvent] = useState<Event | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void loadMyEvents(accessToken, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted)
          setEvent(items.find((item) => item.id === id) ?? null);
      },
      () => {
        if (!controller.signal.aborted) setFailed(true);
      },
    );
    return () => controller.abort();
  }, [id, accessToken]);

  if (event) return <EventDraftEditor existing={event} />;
  return (
    <CatalogSubpage title="Edit event">
      {failed ? (
        <p role="alert">Unable to load your event.</p>
      ) : event === null ? (
        <p role="alert">This event is unavailable for editing.</p>
      ) : (
        <p role="status">Loading your event…</p>
      )}
      <Link className="text-link" to="/events/my">
        My events
      </Link>
    </CatalogSubpage>
  );
}

function eventDraft(event: Event): EventDraft {
  const localTime = (date: string) =>
    kyivMinute(new Date(date)).replace("T", " ");
  return {
    title: event.title,
    category: event.category,
    location: event.location,
    description: event.description,
    organizers: event.organizers.join(", "),
    beginAt: localTime(event.beginAt),
    endAt: event.endAt ? localTime(event.endAt) : "",
    photo: event.image?.lg ?? event.imageUrl ?? "",
    tickets: [],
  };
}

function EventDraftEditor({ existing }: { existing?: Event }) {
  const [original] = useState(() => (existing ? eventDraft(existing) : null));
  const [draft, setDraft] = useState(() => original ?? loadEventDraft());
  const [notice, setNotice] = useState<DraftNotice | null>(null);
  const [validation, setValidation] = useState<{
    fields: string[];
    message: string;
  } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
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

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    event.currentTarget.value = "";
    setPhotoError("");
    if (
      !photoTypes.includes(file.type) ||
      file.size > photoLimit ||
      !file.size
    ) {
      setPhotoError("Choose a JPG, PNG or WebP photo up to 2 MB.");
      return;
    }

    setReadingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string")
        updateDraft("photo", reader.result);
    };
    reader.onerror = () =>
      setPhotoError("Couldn’t read this photo. Try another file.");
    reader.onloadend = () => setReadingPhoto(false);
    reader.readAsDataURL(file);
  }

  async function submitEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (restoring || readingPhoto || publishInProgress.current || publishedId)
      return;

    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const publishing =
      submitter instanceof HTMLButtonElement && submitter.value === "publish";
    const action = existing
      ? "save this event"
      : publishing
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
      publishing || Boolean(existing),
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

    if (publishing) {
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
        const organizers = parseOrganizers(next.organizers);
        if (existing && original) {
          const id = existing.id;
          const changes = {
            title: next.title !== original.title ? next.title : undefined,
            description:
              next.description !== original.description
                ? next.description
                : undefined,
            category:
              next.category !== original.category ? next.category : undefined,
            location:
              next.location !== original.location ? next.location : undefined,
            beginAt: next.beginAt !== original.beginAt ? beginAt : undefined,
            endAt: next.endAt !== original.endAt ? endAt : undefined,
          };
          if (Object.values(changes).some((value) => value !== undefined)) {
            const updated = await updateEvent(id, changes, accessToken);
            if (changes.endAt === null && updated.endAt)
              throw new Error("The API did not remove the end time.");
          }
          if (next.organizers !== original.organizers) {
            await updateEventOrganizers(id, organizers, accessToken);
          }
          if (next.photo !== original.photo) {
            if (next.photo) await uploadEventImage(id, next.photo, accessToken);
            else await removeEventImage(id, accessToken);
          }
          navigate("/events/my");
          return;
        }
        const id = await createEvent(
          {
            title: next.title,
            description: next.description,
            category: next.category,
            location: next.location,
            beginAt,
            endAt: endAt ?? undefined,
          },
          accessToken,
        );
        setPublishedId(id);
        clearLocalEventDraft();
        const missing: string[] = [];
        for (const ticket of offers) {
          try {
            await createTicketOffer(
              id,
              ticket.price,
              ticket.stock,
              accessToken,
              ticket.title,
            );
          } catch (error) {
            missing.push(
              `“${ticket.title}” could not be added. ${apiErrorMessage(error, "Check My events before retrying.")}`,
            );
          }
        }
        if (organizers.length) {
          try {
            await updateEventOrganizers(id, organizers, accessToken);
          } catch {
            missing.push("The organizers could not be saved.");
          }
        }
        if (next.photo) {
          try {
            await uploadEventImage(id, next.photo, accessToken);
          } catch {
            missing.push("The photo could not be saved.");
          }
        }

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
            <div className="workspace-field workspace-field-wide draft-photo">
              <div className="draft-photo-label">
                <span id="draft-photo-label">Event photo</span>
                <small id="draft-photo-hint">
                  JPG, PNG or WebP up to 2 MB.
                </small>
              </div>
              <input
                ref={photoInput}
                hidden
                type="file"
                accept={photoTypes.join(",")}
                disabled={readingPhoto}
                onChange={choosePhoto}
              />
              <div className="draft-photo-actions">
                <button
                  className="workspace-secondary-button"
                  id="draft-photo-button"
                  type="button"
                  aria-labelledby="draft-photo-label draft-photo-button"
                  aria-describedby="draft-photo-hint"
                  disabled={readingPhoto}
                  onClick={() => photoInput.current?.click()}
                >
                  {draft.photo ? "Choose another file" : "Choose file"}
                </button>
                {draft.photo && (
                  <button
                    className="workspace-secondary-button"
                    type="button"
                    onClick={() => {
                      updateDraft("photo", "");
                      setPhotoError("");
                    }}
                    disabled={readingPhoto}
                  >
                    Remove photo
                  </button>
                )}
              </div>
              {photoError && (
                <small className="workspace-field-error" role="alert">
                  {photoError}
                </small>
              )}
            </div>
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
