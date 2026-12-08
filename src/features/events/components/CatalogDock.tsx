import { useContext } from "react";
import { Link, NavLink, useMatch, useSearchParams } from "react-router";
import { AuthSessionContext } from "../../auth/AuthSessionContext";
import { authSearchParams } from "../../auth/authLocation";
import { CatalogIcon } from "./CatalogIcon";

const destinations = [
  { path: "/events/my", label: "My events", icon: "ticket" },
  { path: "/events/expired", label: "Expired events", icon: "history" },
  { path: "/", label: "Home", icon: "home" },
] as const;

export function CatalogDock() {
  const { accessToken } = useContext(AuthSessionContext);
  const isCatalog = Boolean(useMatch({ path: "/events", end: true }));
  const [searchParams] = useSearchParams();
  const favoritesOnly = isCatalog && searchParams.has("favorites");
  const nextSearch = new URLSearchParams(isCatalog ? searchParams : undefined);
  nextSearch.delete("page");

  if (favoritesOnly) nextSearch.delete("favorites");
  else nextSearch.set("favorites", "1");

  return (
    <nav className="catalog-dock" aria-label="Catalog shortcuts">
      <NavLink className="dock-button" to="/events/new" end>
        <CatalogIcon name="plus" />
        <span>Add event</span>
      </NavLink>
      <Link
        className="dock-button"
        to={{ pathname: "/events", search: nextSearch.toString() }}
        aria-label="Favorites"
        title={favoritesOnly ? "Show all events" : "Favorites"}
        aria-current={favoritesOnly ? "page" : undefined}
      >
        <CatalogIcon name="heart" />
        <span>Favorites</span>
      </Link>
      <NavLink className="dock-button" to="/my-tickets" end>
        <CatalogIcon name="ticket" />
        <span>My tickets</span>
      </NavLink>
      {accessToken ? (
        <NavLink className="dock-button" to="/profile" end>
          <CatalogIcon name="profile" />
          <span>Profile</span>
        </NavLink>
      ) : (
        <Link
          className="dock-button"
          to={{ search: authSearchParams(searchParams, "login").toString() }}
          preventScrollReset
          aria-haspopup="dialog"
        >
          <CatalogIcon name="profile" />
          <span>Profile</span>
        </Link>
      )}
      <details
        className="dock-more"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }}
      >
        <summary className="dock-button">
          <CatalogIcon name="more" />
          <span>More</span>
        </summary>
        <div className="dock-more-links">
          {destinations.map(({ path, label, icon }) => (
            <NavLink
              className="dock-button"
              key={path}
              to={path}
              end
              onClick={(event) => {
                const disclosure = event.currentTarget.closest("details");
                const summary = disclosure?.querySelector("summary");
                summary?.focus();
                if (disclosure) disclosure.open = false;
              }}
            >
              <CatalogIcon name={icon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </details>
    </nav>
  );
}
