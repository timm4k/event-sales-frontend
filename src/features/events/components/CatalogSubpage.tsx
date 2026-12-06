import type { ReactNode } from "react";
import { Link } from "react-router";
import { CatalogDock } from "./CatalogDock";

export function CatalogSubpage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      className="catalog catalog-subpage"
      aria-labelledby="catalog-title"
    >
      <h1 id="catalog-title" className="display-heading display-heading--page">
        {title}
      </h1>
      <div className="catalog-subpage-nav">
        <Link className="text-link" to="/events">
          <span aria-hidden="true">←</span> All events
        </Link>
        <CatalogDock />
      </div>
      {children}
    </section>
  );
}
