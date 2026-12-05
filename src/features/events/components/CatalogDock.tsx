import { Link } from "react-router";
import { ThemeToggle } from "../../../components/navigation/ThemeToggle";

import { CatalogIcon } from "./CatalogIcon";

export type DockPanel = "add" | "profile" | "settings" | "tickets";

const panels = [
  { value: "add", label: "Add New", icon: "plus" },
  { value: "profile", label: "Profile", icon: "profile" },
  { value: "settings", label: "Settings", icon: "settings" },
  { value: "tickets", label: "My tickets", icon: "ticket" },
] as const;

const descriptions: Record<Exclude<DockPanel, "settings">, string> = {
  add: "Event creation will be available in the organizer area.",
  profile: "Profiles will be available when account access is connected.",
  tickets: "Purchased tickets will appear here when checkout is available.",
};

type CatalogDockProps = {
  favoritesOnly: boolean;
  panel: DockPanel | null;
  onFavorites: () => void;
  onPanel: (panel: DockPanel) => void;
};

export function CatalogDock({
  favoritesOnly,
  panel,
  onFavorites,
  onPanel,
}: CatalogDockProps) {
  const activePanel = panels.find((item) => item.value === panel);

  return (
    <>
      <div className="catalog-dock" role="group" aria-label="Catalog shortcuts">
        <Link className="dock-button" to="/" aria-label="Home" title="Home">
          <CatalogIcon name="home" />
        </Link>
        <button
          className="dock-button"
          type="button"
          aria-label="Favorites"
          title="Favorites"
          aria-pressed={favoritesOnly}
          onClick={onFavorites}
        >
          <CatalogIcon name="heart" />
        </button>
        {panels.map(({ value, label, icon }) => (
          <button
            className="dock-button"
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-expanded={panel === value}
            aria-controls={panel === value ? "catalog-dock-panel" : undefined}
            onClick={() => onPanel(value)}
          >
            <CatalogIcon name={icon} />
          </button>
        ))}
      </div>
      {activePanel && (
        <section
          className="dock-panel"
          id="catalog-dock-panel"
          aria-label={activePanel.label}
        >
          <h2>{activePanel.label}</h2>
          {activePanel.value === "settings" ? (
            <ThemeToggle />
          ) : (
            <p>{descriptions[activePanel.value]}</p>
          )}
        </section>
      )}
    </>
  );
}
