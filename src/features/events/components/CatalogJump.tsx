import { useCallback, useState, type MouseEvent } from "react";
import { Link, useNavigate } from "react-router";
import { TicketTransition } from "../../../effects/ticket-transition/TicketTransition";

export function CatalogJump() {
  const [opening, setOpening] = useState(false);
  const navigate = useNavigate();
  const finish = useCallback(() => navigate("/events"), [navigate]);

  function start(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;

    event.preventDefault();
    setOpening(true);
  }

  return (
    <div className="lineup-jump">
      <Link className="lineup-jump-link" to="/events" onClick={start}>
        Jump to events <span aria-hidden="true">↗</span>
      </Link>
      {opening && <TicketTransition onFinish={finish} />}
    </div>
  );
}
