import { Link } from "react-router";

export function AllEventsLink() {
  return (
    <Link className="text-link all-events-link" to="/events">
      <span aria-hidden="true">←</span> All events
    </Link>
  );
}
