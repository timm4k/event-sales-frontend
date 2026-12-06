import { Link, NavLink, useMatch, useSearchParams } from "react-router";
import { authSearchParams } from "../../auth/authLocation";
import { CatalogIcon } from "./CatalogIcon";

const destinations = [
  { path: "/events/expired", label: "Expired events", icon: "history" },
  { path: "/my-tickets", label: "My tickets", icon: "ticket" },
] as const;

export function CatalogDock() {
  const isCatalog = Boolean(useMatch({ path: "/events", end: true }));
  const [searchParams] = useSearchParams();
  const favoritesOnly = isCatalog && searchParams.has("favorites");
  const nextSearch = new URLSearchParams(isCatalog ? searchParams : undefined);

  if (favoritesOnly) nextSearch.delete("favorites");
  else nextSearch.set("favorites", "1");

  return (
    <nav className="catalog-dock" aria-label="Catalog shortcuts">
      <Link className="dock-button" to="/" aria-label="Home" title="Home">
        <CatalogIcon name="home" />
      </Link>
      <Link
        className="dock-button"
        to={{ pathname: "/events", search: nextSearch.toString() }}
        aria-label="Favorites"
        title={favoritesOnly ? "Show all events" : "Favorites"}
        aria-current={favoritesOnly ? "page" : undefined}
      >
        <CatalogIcon name="heart" />
        {isCatalog && <span className="dock-label">Favorites</span>}
      </Link>
      <NavLink
        className="dock-button"
        to="/events/new"
        end
        aria-label="Add New"
        title="Add New"
      >
        <CatalogIcon name="plus" />
        {isCatalog && <span className="dock-label">Add event</span>}
      </NavLink>
      <Link
        className="dock-button"
        to={{ search: authSearchParams(searchParams, "login").toString() }}
        preventScrollReset
        aria-label="Profile"
        title="Profile"
        aria-haspopup="dialog"
      >
        <CatalogIcon name="profile" />
      </Link>
      {destinations.map(({ path, label, icon }) => (
        <NavLink
          className="dock-button"
          key={path}
          to={path}
          end
          title={label}
          aria-label={label}
        >
          <CatalogIcon name={icon} />
        </NavLink>
      ))}
    </nav>
  );
}
