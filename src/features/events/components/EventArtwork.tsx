import type { ReactNode } from "react";
import { FoilSurface } from "../../../effects/FoilSurface";

export function EventArtwork({
  category,
  imageSrc,
  eager = false,
  reflective = false,
  fallback,
}: {
  category: string;
  imageSrc?: string | null;
  eager?: boolean;
  reflective?: boolean;
  fallback?: ReactNode;
}) {
  return (
    <>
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
      {!imageSrc && fallback}
    </>
  );
}
