import { useContext } from "react";
import { Link, Navigate } from "react-router";
import { AuthSessionContext } from "../features/auth/AuthSessionContext";
import { CatalogIcon } from "../features/events/components/CatalogIcon";
import { CatalogSubpage } from "../features/events/components/CatalogSubpage";

const profileLinks = [
  { path: "/events/my", label: "My events", icon: "calendar" },
  { path: "/my-tickets", label: "My tickets", icon: "ticket" },
] as const;

export function ProfilePage() {
  const { accessToken, restoring } = useContext(AuthSessionContext);
  if (restoring) return <p role="status">Restoring your session…</p>;
  if (!accessToken) return <Navigate to="/events?auth=login" replace />;

  return (
    <CatalogSubpage title="Profile">
      <div className="profile-links">
        {profileLinks.map(({ path, label, icon }) => (
          <Link className="profile-link" to={path} key={path}>
            <span className="workspace-emblem">
              <CatalogIcon name={icon} />
            </span>
            <span>{label}</span>
            <span className="profile-link-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        ))}
      </div>
    </CatalogSubpage>
  );
}
