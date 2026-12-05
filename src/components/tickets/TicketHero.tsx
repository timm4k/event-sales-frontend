import { FoilSurface } from "../../effects/FoilSurface";
import { Link } from "react-router";
import { NavigationLinks } from "../navigation/SiteNavigation";

export function TicketHero() {
  return (
    <div className="home-hero">
      <section className="admission-ticket">
        <div className="ticket-edge ticket-edge-deep" aria-hidden="true" />
        <div className="ticket-edge" aria-hidden="true" />
        <div className="ticket-edge ticket-edge-top" aria-hidden="true" />
        <FoilSurface className="ticket-stock" />
        <header className="ticket-header">
          <Link className="wordmark" to="/">
            Tiqora
          </Link>
        </header>

        <div className="ticket-main">
          <h1>
            Find your
            <br />
            <em>next night out.</em>
          </h1>
          <p>Music, cinema, workshops and meetups in your city.</p>
          <Link className="primary-link" to="/events">
            Find an event <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="ticket-stub">
          <NavigationLinks themeFirst />
          <span className="stub-barcode" aria-hidden="true" />
        </div>
      </section>
    </div>
  );
}
