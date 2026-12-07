import type { ComponentProps } from "react";
import { Link } from "react-router";
import { CatalogIcon } from "./CatalogIcon";

export function CatalogEmptyState({
  title,
  icon,
  description,
  actionLabel = "Browse events",
  to = "/events",
}: {
  title: string;
  icon: ComponentProps<typeof CatalogIcon>["name"];
  description?: string;
  actionLabel?: string;
  to?: string;
}) {
  return (
    <div className="workspace-panel workspace-ticket">
      <div className="workspace-ticket-content">
        <h2 className="display-heading">{title}</h2>
        {description && <p>{description}</p>}
        <Link className="primary-link" to={to}>
          {actionLabel} <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="workspace-ticket-stub" aria-hidden="true">
        <span className="workspace-emblem">
          <CatalogIcon name={icon} />
        </span>
      </div>
    </div>
  );
}
