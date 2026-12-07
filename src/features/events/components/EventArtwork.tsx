import { FoilSurface } from "../../../effects/FoilSurface";

export function EventArtwork({
  category,
  imageSrc,
  eager = false,
  reflective = false,
}: {
  category: string;
  imageSrc?: string | null;
  eager?: boolean;
  reflective?: boolean;
}) {
  return (
    <div
      className={
        imageSrc ? "event-artwork" : "event-artwork event-poster-stock"
      }
      data-category={category}
      aria-hidden="true"
    >
      {imageSrc ? (
        <img src={imageSrc} alt="" loading={eager ? "eager" : "lazy"} />
      ) : (
        reflective && <FoilSurface canvasEnabled={false} />
      )}
    </div>
  );
}
