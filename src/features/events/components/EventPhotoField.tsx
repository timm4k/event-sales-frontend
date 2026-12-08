import { useRef, useState, type ChangeEvent } from "react";

const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const photoLimit = 2 * 1024 * 1024;

export function EventPhotoField({
  photo,
  reading,
  onReadingChange,
  onChange,
}: {
  photo: string;
  reading: boolean;
  onReadingChange: (reading: boolean) => void;
  onChange: (photo: string) => void;
}) {
  const photoInput = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");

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

    onReadingChange(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onChange(reader.result);
    };
    reader.onerror = () =>
      setPhotoError("Couldn’t read this photo. Try another file.");
    reader.onloadend = () => onReadingChange(false);
    reader.readAsDataURL(file);
  }

  return (
    <div className="workspace-field workspace-field-wide draft-photo">
      <div className="draft-photo-label">
        <span id="draft-photo-label">Event photo</span>
        <small id="draft-photo-hint">JPG, PNG or WebP up to 2 MB.</small>
      </div>
      <input
        ref={photoInput}
        hidden
        type="file"
        accept={photoTypes.join(",")}
        disabled={reading}
        onChange={choosePhoto}
      />
      <div className="draft-photo-actions">
        <button
          className="workspace-secondary-button"
          id="draft-photo-button"
          type="button"
          aria-labelledby="draft-photo-label draft-photo-button"
          aria-describedby="draft-photo-hint"
          disabled={reading}
          onClick={() => photoInput.current?.click()}
        >
          {photo ? "Choose another file" : "Choose file"}
        </button>
        {photo && (
          <button
            className="workspace-secondary-button"
            type="button"
            onClick={() => {
              onChange("");
              setPhotoError("");
            }}
            disabled={reading}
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
  );
}
