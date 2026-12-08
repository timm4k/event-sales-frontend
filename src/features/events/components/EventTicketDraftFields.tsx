import { ticketFieldNames, ticketFields } from "../data/validateTicketOffer";
import type { TicketDraft } from "../data/eventDraft";

export function EventTicketDraftFields({
  tickets,
  onChange,
  disabled,
  invalidFields,
  error,
}: {
  tickets: TicketDraft[];
  onChange: (tickets: TicketDraft[]) => void;
  disabled: boolean;
  invalidFields: readonly string[];
  error?: string;
}) {
  return (
    <section
      className="draft-fields"
      aria-labelledby="draft-tickets-title"
      aria-describedby="draft-tickets-hint"
    >
      <h3
        id="draft-tickets-title"
        className="draft-section-title workspace-field-wide"
      >
        Ticket types <span aria-hidden="true">*</span>
      </h3>
      <p id="draft-tickets-hint" className="workspace-field-wide">
        Add at least one ticket type and set its price and quantity.
      </p>
      {error && (
        <p
          id="draft-tickets-error"
          className="workspace-field-wide"
          role="alert"
        >
          {error}
        </p>
      )}
      {tickets.map((ticket, index) => (
        <fieldset
          key={ticket.id}
          className="draft-ticket-row workspace-field-wide"
          disabled={disabled}
        >
          <legend>Ticket type {index + 1}</legend>
          {ticketFieldNames.map((field) => {
            const { label, attributes } = ticketFields[field];
            const name = `ticket-${ticket.id}-${field}`;
            return (
              <label className="workspace-field" key={field}>
                <span>{label}</span>
                <input
                  {...attributes}
                  name={name}
                  value={ticket[field]}
                  required
                  aria-invalid={invalidFields.includes(name)}
                  aria-describedby={
                    invalidFields.includes(name)
                      ? "draft-tickets-error"
                      : undefined
                  }
                  onChange={(event) =>
                    onChange(
                      tickets.map((row) =>
                        row.id === ticket.id
                          ? { ...row, [field]: event.target.value }
                          : row,
                      ),
                    )
                  }
                />
              </label>
            );
          })}
          <button
            type="button"
            className="workspace-secondary-button"
            aria-label={`Remove ticket type ${index + 1}`}
            onClick={() =>
              onChange(tickets.filter((row) => row.id !== ticket.id))
            }
          >
            Remove
          </button>
        </fieldset>
      ))}
      <div className="workspace-field-wide">
        <button
          type="button"
          name="tickets"
          className="workspace-secondary-button"
          disabled={disabled}
          aria-describedby={
            invalidFields.includes("tickets")
              ? "draft-tickets-error"
              : "draft-tickets-hint"
          }
          onClick={() =>
            onChange([
              ...tickets,
              { id: crypto.randomUUID(), title: "", price: "", stock: "" },
            ])
          }
        >
          Add ticket type
        </button>
      </div>
    </section>
  );
}
