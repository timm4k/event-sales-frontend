import { useSearchParams } from "react-router";
import { scrollToTop } from "../../../app/usePageScroll";

function visiblePages(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let page = start; page <= end; page++) pages.push(page);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);

  return pages;
}

export function usePagination(totalItems: number, pageSize: number) {
  const [params, setParams] = useSearchParams();
  const parsed = Number.parseInt(params.get("page") ?? "1", 10);
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(
    Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1,
    totalPages,
  );
  const start = (page - 1) * pageSize;

  function setPage(nextPage: number) {
    const target = Math.max(1, Math.min(totalPages, nextPage));
    const next = new URLSearchParams(params);
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    setParams(next);
    scrollToTop();
  }

  return {
    page,
    totalPages,
    start,
    end: start + pageSize,
    setPage,
  };
}

export function CatalogPagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav className="catalog-pagination" aria-label="Pagination">
      <button
        type="button"
        className="workspace-secondary-button catalog-page-button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        ←
      </button>
      <div className="catalog-page-numbers">
        {visiblePages(page, totalPages).map((entry, index) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="catalog-page-ellipsis"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              className="workspace-secondary-button catalog-page-button"
              aria-current={entry === page ? "page" : undefined}
              onClick={() => onPageChange(entry)}
            >
              {entry}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        className="workspace-secondary-button catalog-page-button"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        →
      </button>
    </nav>
  );
}
