import { FoilSurface } from "../../../effects/FoilSurface";

export function EventDetailTicket({ title }: { title: string }) {
  return (
    <div className="ticket-visual" aria-hidden="true">
      <FoilSurface className="ticket-preview-stock" />
      <span className="ticket-preview-brand">
        <small>Tiqora</small>
        {title}
      </span>
      <span className="ticket-preview-stub" />
    </div>
  );
}
