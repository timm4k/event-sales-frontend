import type { ReactNode } from "react";
import type { Event } from "../data/events";

const eventArtwork: Record<string, string> = {
  "Autumn Jazz Night": "/images/jazz.jpg",
  "Tech Conference 2026": "/images/technology.jpg",
  "Food & Wine Expo": "/images/food.jpg",
  "Open Air Cinema": "/images/cinema.jpg",
  "Art Exhibition Opening": "/images/art.jpg",
};

export function EventArtwork({
  event,
  eager = false,
  fallback,
}: {
  event: Event;
  eager?: boolean;
  fallback?: ReactNode;
}) {
  const image = eventArtwork[event.title];

  return (
    <>
      <div
        className="event-artwork"
        data-category={event.category}
        aria-hidden="true"
      >
        {image && <img src={image} alt="" loading={eager ? "eager" : "lazy"} />}
      </div>
      {!image && fallback}
    </>
  );
}
