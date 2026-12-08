import { maxEmailLength } from "../../auth/validateEmail";
import type { useTicketOffers } from "../data/useTicketOffers";
import { apiErrorMessage } from "../../../api/apiResponse";
import { ThemedSelect } from "../../../components/controls/ThemedSelect";
import { useContext, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AuthSessionContext } from "../../auth/AuthSessionContext";
import { authSearchParams } from "../../auth/authLocation";
import { saveBookingContact } from "../data/bookingContact";
import { createOrder, formatOrderPrice } from "../data/ordersApi";
import { validateBookingOrder } from "../data/validateBookingOrder";

export function EventTicketOrder({
  offers,
  loadError,
  expired,
}: ReturnType<typeof useTicketOffers> & { expired: boolean }) {
  const { accessToken, restoring, email } = useContext(AuthSessionContext);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const pending = useRef(false);
  const [reserving, setReserving] = useState(false);

  const available = offers?.filter((offer) => offer.stock > 0) ?? [];
  const selected =
    available.find((offer) => offer.id === ticketId) ?? available[0];

  async function reserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !selected || pending.current) return;
    if (expired) {
      setError("This event has ended. Pre-orders are closed.");
      return;
    }

    const form = event.currentTarget;
    const result = validateBookingOrder(form, quantity, selected.stock);
    if (!result.booking) {
      setError(result.message);
      const input = form.elements.namedItem(result.field);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    pending.current = true;
    setReserving(true);
    setError("");
    try {
      const order = await createOrder(
        selected.id,
        result.booking.count,
        accessToken,
      );
      saveBookingContact(order.id, result.booking.contact);
      navigate("/my-tickets");
    } catch (failure) {
      setError(
        apiErrorMessage(
          failure,
          "Couldn’t confirm the reservation. Check My tickets before trying again.",
        ),
      );
    } finally {
      pending.current = false;
      setReserving(false);
    }
  }

  return (
    <section
      className="workspace-panel order-panel preorder-panel"
      aria-labelledby="event-tickets-title"
    >
      <h2 id="event-tickets-title" className="display-heading">
        Pre-order tickets
      </h2>
      <p>Reserve your tickets online. Pay by card or cash at the venue.</p>
      {expired ? (
        <p>This event has ended. Pre-orders are closed.</p>
      ) : loadError ? (
        <p role="alert">{loadError}</p>
      ) : !offers ? (
        <p role="status">Loading tickets…</p>
      ) : !selected ? (
        <p>
          {offers.length
            ? "Tickets are sold out."
            : "No tickets available yet."}
        </p>
      ) : (
        <form
          className="order-form"
          noValidate
          onSubmit={reserve}
          onChange={() => setError("")}
        >
          <ThemedSelect
            label="Ticket"
            showLabel
            value={selected.id}
            disabled={reserving}
            onChange={(value) => {
              setTicketId(value);
              setQuantity("1");
              setError("");
            }}
            options={offers.map((offer, index) => {
              const title =
                offer.title?.trim() ||
                (offers.length === 1 ? "Ticket" : "Ticket " + (index + 1));
              const soldOut = offer.stock < 1;
              return {
                value: offer.id,
                label: `${title} · ${formatOrderPrice(offer.price)}${soldOut ? " · Sold out" : ""}`,
                disabled: soldOut,
              };
            })}
          />
          <label>
            Quantity
            <input
              type="number"
              name="quantity"
              min={1}
              max={selected.stock}
              step={1}
              required
              value={quantity}
              disabled={reserving}
              onChange={(event) => {
                setQuantity(event.target.value);
                setError("");
              }}
            />
          </label>
          <small>{selected.stock} available</small>
          {restoring ? (
            <p role="status">Restoring your session…</p>
          ) : accessToken ? (
            <>
              <fieldset className="booking-contact" disabled={reserving}>
                <legend>Contact details</legend>
                <label>
                  First name
                  <input
                    name="firstName"
                    autoComplete="given-name"
                    maxLength={80}
                    required
                  />
                </label>
                <label>
                  Last name
                  <input
                    name="lastName"
                    autoComplete="family-name"
                    maxLength={80}
                    required
                  />
                </label>
                <label>
                  Phone number
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={30}
                    required
                  />
                </label>
                <label>
                  Email address
                  <input
                    key={email}
                    name="email"
                    type="email"
                    autoComplete="email"
                    defaultValue={email}
                    maxLength={maxEmailLength}
                    required
                  />
                </label>
                <small>
                  Contact details are saved for your reference in this tab.
                </small>
              </fieldset>
              <button
                type="submit"
                className="primary-link"
                disabled={reserving}
              >
                {reserving ? "Reserving…" : "Confirm pre-order"}
              </button>
            </>
          ) : (
            <Link
              className="primary-link"
              to={{ search: authSearchParams(params, "login").toString() }}
            >
              Log in to reserve
            </Link>
          )}
          {error && (
            <p className="order-error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}
      {(expired || !selected) && (
        <button
          type="button"
          className="primary-link preorder-unavailable"
          disabled
        >
          Confirm pre-order
        </button>
      )}
    </section>
  );
}
