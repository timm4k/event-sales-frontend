import { FoilSurface } from "../../../effects/FoilSurface";

export function EventDetailTicket({
  date,
  location,
}: {
  date: string;
  location: string;
}) {
  return (
    <div className="ticket-visual" aria-hidden="true">
      <FoilSurface className="ticket-preview-stock" />
      <div className="ticket-preview-brand">
        <small className="brand-script">Tiqora</small>
        <strong>{date}</strong>
        <span>{location}</span>
      </div>
      <span className="ticket-preview-stub" />
    </div>
  );
}
