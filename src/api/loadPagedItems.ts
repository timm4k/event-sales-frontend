export type PagedItems<T> = { items: T[]; totalPages: number };

export function pageUrl(path: string, page: number, pageSize: number) {
  return `${path}?page=${page}&pageSize=${pageSize}`;
}

export async function loadPagedItems<T extends { id: string }>(
  path: string,
  loadPage: (url: string) => Promise<PagedItems<T>>,
) {
  const items = new Map<string, T>();
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    const data = await loadPage(pageUrl(path, page, 100));
    if (
      !data ||
      !Array.isArray(data.items) ||
      !Number.isSafeInteger(data.totalPages) ||
      data.totalPages < 0
    ) {
      throw new Error("The server returned an invalid list.");
    }
    totalPages = data.totalPages;
    for (const item of data.items) {
      if (!item || typeof item.id !== "string" || !item.id) {
        throw new Error("The server returned an item without an ID.");
      }
      items.set(item.id, item);
    }
  }
  return [...items.values()];
}
