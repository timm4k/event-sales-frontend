import { ThemedSelect } from "../../../components/controls/ThemedSelect";
import { useContext, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { AuthSessionContext } from "../../auth/AuthSessionContext";
import { authSearchParams } from "../../auth/authLocation";
import { saveBookingContact } from "../data/bookingContact";
import {
  createOrder,
  formatOrderPrice,
  loadTicketOffers,
  orderError,
  type TicketOffer,
} from "../data/ordersApi";

export function useTicketOffers(eventId: string | undefined) {
  const [offers, setOffers] = useState<TicketOffer[] | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();
    void loadTicketOffers(eventId, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setOffers(items);
      },
      (failure) => {
        if (!controller.signal.aborted) {
          setLoadError(orderError(failure, "Unable to load tickets."));
        }
      },
    );
    return () => controller.abort();
  }, [eventId]);

  return { offers, loadError };
}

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
    const count = Number(quantity);
    if (!Number.isSafeInteger(count) || count < 1 || count > selected.stock) {
      setError(`Choose a quantity between 1 and ${selected.stock}.`);
      return;
    }
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get("firstName") ?? "").trim();
    const lastName = String(data.get("lastName") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const namePattern = /^[\p{L}\p{M}]+(?:[ .’'ʼ-][\p{L}\p{M}]+)*$/u;
    if (!namePattern.test(firstName) || !namePattern.test(lastName)) {
      setError("Enter a valid first and last name.");
      return;
    }
    if (
      !/^\+?[\d(). -]+$/.test(phone) ||
      !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))
    ) {
      setError("Enter a valid phone number with 7 to 15 digits.");
      return;
    }
    pending.current = true;
    setReserving(true);
    setError("");
    try {
      const order = await createOrder(selected.id, count, accessToken);
      saveBookingContact(order.id, {
        firstName,
        lastName,
        phone,
        email: String(data.get("email") ?? "").trim(),
      });
      navigate("/my-tickets");
    } catch (failure) {
      setError(
        orderError(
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
                    maxLength={254}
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
