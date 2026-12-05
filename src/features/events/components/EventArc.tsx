import { useRef, useState, type PointerEvent } from "react";
import { EventCard } from "./EventCard";
import type { Event } from "../data/events";

export function EventArc({ events }: { events: readonly Event[] }) {
  const [selected, setSelected] = useState(0);
  const drag = useRef<{ x: number; y: number; started: boolean } | null>(null);
  const total = events.length;
  const active = Math.min(selected, total - 1);

  function move(offset: number) {
    setSelected((active + offset + total) % total);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.isPrimary && event.button === 0 && total > 1) {
      drag.current = { x: event.clientX, y: event.clientY, started: false };
    }
  }

  function updateDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !event.isPrimary) return;

    const track = event.currentTarget;
    const distance = event.clientX - drag.current.x;
    if (!drag.current.started) {
      if (
        Math.abs(distance) < 8 ||
        Math.abs(distance) < Math.abs(event.clientY - drag.current.y)
      )
        return;
      drag.current.started = true;
      track.setPointerCapture(event.pointerId);
      track.dataset.dragging = "";
    }

    track.style.setProperty(
      "--arc-drag",
      `${Math.max(-170, Math.min(170, distance * 0.75))}px`,
    );
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !event.isPrimary) return;

    const track = event.currentTarget;
    const distance = event.clientX - drag.current.x;
    if (
      event.type === "pointerup" &&
      drag.current.started &&
      Math.abs(distance) > 40
    ) {
      move(distance < 0 ? 1 : -1);
    }
    drag.current = null;
    track.style.removeProperty("--arc-drag");
    delete track.dataset.dragging;
  }

  return (
    <div
      className="event-arc"
      role="region"
      aria-label="Event carousel"
      onKeyDown={(event) => {
        if (
          total < 2 ||
          (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
        )
          return;
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }}
    >
      <div
        className="arc-track"
        onPointerDown={startDrag}
        onPointerMove={updateDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onPointerLeave={(event) => {
          if (!drag.current?.started) endDrag(event);
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        {events.map((event, index) => {
          const distance = (index - active + total) % total;
          const slot =
            distance > Math.floor(total / 2) ? distance - total : distance;
          return (
            <div
              key={event.id}
              className="arc-item"
              data-slot={slot}
              hidden={Math.abs(slot) > 2}
            >
              <EventCard event={event} />
            </div>
          );
        })}
      </div>
      {total > 1 && (
        <div className="arc-controls">
          <button
            type="button"
            aria-label="Previous event"
            onClick={() => move(-1)}
          >
            ←
          </button>
          <span role="status">
            {active + 1} / {total}
          </span>
          <button type="button" aria-label="Next event" onClick={() => move(1)}>
            →
          </button>
        </div>
      )}
    </div>
  );
}
