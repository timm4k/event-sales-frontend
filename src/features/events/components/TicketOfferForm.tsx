import { useRef, useState, type FormEvent } from "react";
import { createTicketOffer, orderError } from "../data/ordersApi";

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
  const [notice, setNotice] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inProgress.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    if (!title) {
      setError("Enter a ticket title.");
      return;
    }
    const price = Number(data.get("price"));
    const stock = Number(data.get("stock"));
    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isSafeInteger(stock) ||
      stock < 1
    ) {
      setError("Enter a valid price and a positive whole quantity.");
      return;
    }
    inProgress.current = true;
    setBusy(true);
    setError("");
    setNotice("");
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
        orderError(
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
      <form className="order-form" onSubmit={submit}>
        <label>
          Ticket title
          <input
            name="title"
            required
            type="text"
            maxLength={80}
            disabled={busy}
          />
        </label>
        <label>
          Price
          <input
            name="price"
            type="number"
            min={0}
            step={0.01}
            required
            disabled={busy}
          />
        </label>
        <label>
          Stock
          <input
            name="stock"
            type="number"
            min={1}
            step={1}
            required
            disabled={busy}
          />
        </label>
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
