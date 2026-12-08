import {
  ticketFieldNames,
  ticketFields,
  validateTicketOffer,
  type TicketField,
} from "../data/validateTicketOffer";
import { apiErrorMessage } from "../../../api/apiResponse";
import { useRef, useState, type FormEvent } from "react";
import { createTicketOffer } from "../data/ordersApi";

export function TicketOfferForm({
  eventId,
  accessToken,
}: {
  eventId: string;
  accessToken: string;
}) {
  const inProgress = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState<TicketField>();
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inProgress.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const result = validateTicketOffer({
      title: String(data.get("title") ?? ""),
      price: String(data.get("price") ?? ""),
      stock: String(data.get("stock") ?? ""),
    });
    setNotice("");
    setInvalidField(result.field);
    if (!result.offer) {
      setError(result.message);
      const field = form.elements.namedItem(result.field);
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    const { title, price, stock } = result.offer;
    inProgress.current = true;
    setBusy(true);
    setError("");
    try {
      const ticket = await createTicketOffer(
        eventId,
        price,
        stock,
        accessToken,
        title,
      );
      setNotice(
        `${ticket.title || title} added. ${ticket.stock} available for pre-order.`,
      );
      form.reset();
    } catch (failure) {
      setError(
        apiErrorMessage(
          failure,
          "Couldn’t confirm that the tickets were added. Check the event’s ticket list before trying again.",
        ),
      );
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  }

  return (
    <details className="ticket-offer-editor">
      <summary className="workspace-secondary-button">Add tickets</summary>
      <form className="order-form" noValidate onSubmit={submit}>
        {ticketFieldNames.map((field) => (
          <label key={field}>
            {ticketFields[field].label}
            <input
              {...ticketFields[field].attributes}
              name={field}
              required
              disabled={busy}
              aria-invalid={invalidField === field}
              onChange={() => {
                if (invalidField) {
                  setInvalidField(undefined);
                  setError("");
                }
              }}
            />
          </label>
        ))}
        <button className="primary-link" type="submit" disabled={busy}>
          {busy ? "Adding…" : "Create ticket offer"}
        </button>
        {error && (
          <p className="order-error" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
      </form>
    </details>
  );
}
