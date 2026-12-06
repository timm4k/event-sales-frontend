import type { ReactNode } from "react";
import type { Event } from "../data/events";

const eventArtwork: Record<string, string> = {
  "Autumn Jazz Night": "/images/jazz.jpg",
  "Tech Conference 2027": "/images/technology.jpg",
  "Food & Wine Expo": "/images/food.jpg",
  "Open Air Cinema": "/images/cinema.jpg",
  "Art Exhibition Opening": "/images/art.jpg",
};

export function EventArtwork({
  event,
  imageSrc,
  eager = false,
  ticketBackdrop = false,
  fallback,
}: {
  event: Pick<Event, "title" | "category">;
  imageSrc?: string;
  eager?: boolean;
  ticketBackdrop?: boolean;
  fallback?: ReactNode;
}) {
  const image = imageSrc ?? eventArtwork[event.title];

  return (
    <>
      <div
        className={
          !image && ticketBackdrop
            ? "event-artwork event-poster-stock"
            : "event-artwork"
        }
        data-category={event.category}
        aria-hidden="true"
      >
        {image && <img src={image} alt="" loading={eager ? "eager" : "lazy"} />}
      </div>
      {!image && fallback}
    </>
  );
}
