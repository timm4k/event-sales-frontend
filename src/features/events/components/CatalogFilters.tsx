import type { ReactNode } from "react";
import { useSearchParams } from "react-router";
import { CatalogIcon } from "./CatalogIcon";
import { categories, type Event } from "../data/events";

export function useFilterParams() {
  const [params, setParams] = useSearchParams();
  return {
    query: params.get("q") ?? "",
    category: params.get("category") ?? "",
    tickets: params.get("tickets") ?? "",
    set(name: string, value: string, replace = false) {
      const next = new URLSearchParams(params);
      if (value) next.set(name, value);
      else next.delete(name);
      next.delete("page");
      setParams(next, { replace });
    },
  };
}

export const matchesSearch = (
  query: string,
  ...fields: (string | undefined)[]
) =>
  fields
    .join(" ")
    .toLocaleLowerCase("en-GB")
    .includes(query.trim().toLocaleLowerCase("en-GB"));

export function matchesCatalogEvent(
  event: Event,
  {
    query,
    category,
  }: Pick<ReturnType<typeof useFilterParams>, "query" | "category">,
) {
  return (
    (!category || event.category === category) &&
    matchesSearch(
      query,
      event.title,
      event.location,
      event.description,
      event.category,
    )
  );
}

export function CatalogFilters({
  filters,
  eventCategories = [],
  searchLabel = "Search events",
  placeholder = "Search events or cities",
  children,
}: {
  filters: ReturnType<typeof useFilterParams>;
  eventCategories?: string[];
  searchLabel?: string;
  placeholder?: string;
  children: ReactNode;
}) {
  const choices = [
    ...new Set([...categories, ...eventCategories, filters.category]),
  ].filter(Boolean);
  return (
    <div className="catalog-filters catalog-filters--three">
      <div className="catalog-search-field">
        <CatalogIcon name="search" />
        <input
          className="catalog-search"
          type="search"
          aria-label={searchLabel}
          placeholder={placeholder}
          value={filters.query}
          onChange={(event) => filters.set("q", event.target.value, true)}
        />
      </div>
      <select
        className="catalog-category"
        aria-label="Event category"
        value={filters.category}
        onChange={(event) => filters.set("category", event.target.value)}
      >
        <option value="">All categories</option>
        {choices.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
      {children}
    </div>
  );
}
