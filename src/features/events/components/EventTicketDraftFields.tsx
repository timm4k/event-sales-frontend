import type { TicketDraft } from "../data/eventDraft";

export function EventTicketDraftFields({ tickets, onChange, disabled }: {
  tickets: TicketDraft[];
  onChange: (tickets: TicketDraft[]) => void;
  disabled: boolean;
}) {
  return (
    <section className="draft-fields" aria-labelledby="draft-tickets-title">
      <h3 id="draft-tickets-title" className="draft-section-title workspace-field-wide">Ticket types</h3>
      <p className="workspace-field-wide">Set the price and quantity for each ticket type.</p>
      {tickets.map((ticket, index) => (
        <fieldset key={ticket.id} className="draft-ticket-row workspace-field-wide" disabled={disabled}>
          <legend>Ticket type {index + 1}</legend>
          {([
            ["title", "Ticket title", { maxLength: 80 }],
            ["price", "Price", { type: "number", min: 0, step: "0.01" }],
            ["stock", "Stock", { type: "number", min: 1, max: 2147483647, step: 1 }],
          ] as const).map(([field, label, attributes]) => (
            <label className="workspace-field" key={field}>
              <span>{label}</span>
              <input {...attributes} name={`ticket-${ticket.id}-${field}`} value={ticket[field]}
                onChange={(event) => onChange(tickets.map((row) => row.id === ticket.id
                  ? { ...row, [field]: event.target.value }
                  : row))} />
            </label>
          ))}
          <button type="button" className="workspace-secondary-button" aria-label={`Remove ticket type ${index + 1}`}
            onClick={() => onChange(tickets.filter((row) => row.id !== ticket.id))}>Remove</button>
        </fieldset>
      ))}
      <div className="workspace-field-wide">
        <button type="button" className="workspace-secondary-button" disabled={disabled}
          onClick={() => onChange([...tickets, { id: crypto.randomUUID(), title: "", price: "", stock: "" }])}>
          Add ticket type
        </button>
      </div>
    </section>
  );
}
