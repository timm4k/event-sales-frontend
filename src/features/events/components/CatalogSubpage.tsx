import { AllEventsLink } from "./AllEventsLink";
import type { ReactNode } from "react";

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
      <h1
        id="catalog-title"
        className="display-heading display-heading--page display-heading--highlight"
      >
        {title}
      </h1>
      <div className="catalog-subpage-nav">
        <AllEventsLink />
      </div>
      {children}
    </section>
  );
}
