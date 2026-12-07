import { EventDatePicker } from "../features/events/components/EventDatePicker";
import { useContext, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { authSearchParams } from "../features/auth/authLocation";
import { EventDraftPreview } from "../features/events/components/EventDraftPreview";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";
import {
  loadEventDraft,
  saveEventDraft,
} from "../features/events/data/eventDraft";
import { kyivMinute } from "../features/events/data/eventDates";
import { validateEventDraft } from "../features/events/data/validateEventDraft";
import { categories, eventPath } from "../features/events/data/events";
import {
  createEvent,
  updateEventOrganizers,
  uploadEventImage,
} from "../features/events/data/eventsApi";

const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const photoLimit = 2 * 1024 * 1024;
export function AddEventPage({ profileId }: { profileId?: string }) {
  return <EventDraftEditor key={profileId ?? ""} profileId={profileId} />;
}

function EventDraftEditor({ profileId }: { profileId?: string }) {
  const [draft, setDraft] = useState(() => loadEventDraft(profileId));
  const [notice, setNotice] = useState("");
  const [validation, setValidation] = useState<{
    fields: string[];
    message: string;
  } | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");
  const [readingPhoto, setReadingPhoto] = useState(false);
  const { accessToken } = useContext(AuthSessionContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [publishing, setPublishing] = useState(false);
  const publishInProgress = useRef(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  function updateDraft(field: keyof typeof draft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
    setNotice("");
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
    if (readingPhoto || publishInProgress.current || publishedId) return;

    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const publishing =
      submitter instanceof HTMLButtonElement && submitter.value === "publish";
    const action = publishing ? "publish this event" : "save this draft";
    setNotice("");
    const { draft: next, beginAt, endAt, invalidFields, details } = validateEventDraft(draft, publishing);

    if (invalidFields.length) {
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
      if (!accessToken) {
        setSearchParams(authSearchParams(searchParams, "login"), { replace: true });
        return;
      }
      if (!beginAt) return;

      publishInProgress.current = true;
      setPublishing(true);
      setValidation(null);
      try {
        const id = await createEvent({
          title: next.title,
          description: next.description,
          category: next.category,
          location: next.location,
          beginAt,
          endAt: endAt ?? undefined,
        }, accessToken);
        setPublishedId(id);

        const organizers = next.organizers.split(",").map((name) => name.trim()).filter(Boolean);
        const missing: string[] = [];
        if (organizers.length) {
          try {
            await updateEventOrganizers(id, organizers, accessToken);
          } catch {
            missing.push("organizers");
          }
        }
        if (next.photo) {
          try {
            await uploadEventImage(id, next.photo, accessToken);
          } catch {
            missing.push("the photo");
          }
        }

        if (missing.length) {
          setValidation({
            fields: [],
            message: `Event published, but ${missing.join(" and ")} could not be saved.`,
          });
        } else {
          navigate("/events/my");
        }
      } catch (error) {
        setValidation({
          fields: [],
          message: error instanceof Error ? error.message : "Unable to publish this event. Please try again.",
        });
      } finally {
        publishInProgress.current = false;
        setPublishing(false);
      }
      return;
    }

    setValidation(null);
    try {
      saveEventDraft(next, profileId);
      setDraft(next);
      setNotice(
        profileId
          ? "Draft saved for this profile on this device."
          : "Guest draft saved on this device.",
      );
    } catch {
      setNotice(
        "Couldn’t save your draft. Check browser storage or choose a smaller photo.",
      );
    }
  }

  return (
    <CatalogSubpage title="Add event">
      <div className="workspace-panel workspace-draft">
        <form className="workspace-form" noValidate onSubmit={submitEvent}>
          <div className="workspace-field-wide">
            <h2 className="display-heading">Event details</h2>
            <p>
              {profileId
                ? "Drafts for this profile are saved on this device."
                : "Guest drafts are saved on this device."}
            </p>
          </div>
          <label className="workspace-field workspace-field-wide">
            <span>
              Event name <span aria-hidden="true">*</span>
            </span>
            <input
              name="title"
              aria-invalid={validation?.fields.includes("title") || undefined}
              value={draft.title}
              required
              maxLength={120}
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
              aria-invalid={validation?.fields.includes("category") || undefined}
              value={draft.category}
              onChange={(event) => updateDraft("category", event.target.value)}
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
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
          <label className="workspace-field workspace-field-wide">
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
              maxLength={160}
              onChange={(event) => updateDraft("location", event.target.value)}
            />
          </label>
          <div className="workspace-field workspace-field-wide">
            <label htmlFor="draft-organizers">Organizers</label>
            <input
              id="draft-organizers"
              value={draft.organizers}
              maxLength={500}
              aria-describedby="draft-organizers-hint"
              onChange={(event) =>
                updateDraft("organizers", event.target.value)
              }
            />
            <small id="draft-organizers-hint">
              Separate multiple names with commas.
            </small>
          </div>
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
              maxLength={2000}
              onChange={(event) =>
                updateDraft("description", event.target.value)
              }
            />
          </div>
          <div className="workspace-field workspace-field-wide">
            <span id="draft-photo-label">Event photo</span>
            <input
              ref={photoInput}
              hidden
              type="file"
              accept={photoTypes.join(",")}
              disabled={readingPhoto}
              onChange={choosePhoto}
            />
            <button
              className="workspace-secondary-button workspace-file-button"
              id="draft-photo-button"
              type="button"
              aria-labelledby="draft-photo-label draft-photo-button"
              aria-describedby="draft-photo-hint"
              disabled={readingPhoto}
              onClick={() => photoInput.current?.click()}
            >
              {draft.photo ? "Choose another file" : "Choose file"}
            </button>
            <small id="draft-photo-hint">JPG, PNG or WebP up to 2 MB.</small>
            {photoError && (
              <small className="workspace-field-error" role="alert">
                {photoError}
              </small>
            )}
            {draft.photo && (
              <button
                className="workspace-secondary-button workspace-file-button"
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
          <div className="workspace-actions workspace-field-wide">
            <button
              className="workspace-secondary-button"
              type="submit"
              value="draft"
              disabled={readingPhoto || publishing || Boolean(publishedId)}
            >
              Save draft
            </button>
            <button
              className="primary-link"
              type="submit"
              value="publish"
              disabled={readingPhoto || publishing || Boolean(publishedId)}
            >
              {publishing ? "Publishing…" : "Publish event"}
            </button>
            {publishedId && !publishing && (
              <>
                <Link className="text-link" to={eventPath(publishedId)}>View event</Link>
                <Link className="text-link" to="/events/my">My events</Link>
              </>
            )}
            {validation && (
              <p className="workspace-field-wide" role="alert">
                {validation.message}
              </p>
            )}
            {notice && <p role="status">{notice}</p>}
          </div>
        </form>
        <EventDraftPreview draft={draft} />
      </div>
    </CatalogSubpage>
  );
}
