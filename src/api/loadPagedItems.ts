export type PagedItems<T> = { items: T[]; totalPages: number };

export async function loadPagedItems<T extends { id: string }>(
  loadPage: (page: number, pageSize: number) => Promise<PagedItems<T>>,
) {
  const items = new Map<string, T>();
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    const data = await loadPage(page, 100);
    if (!Array.isArray(data.items) || !Number.isSafeInteger(data.totalPages) || data.totalPages < 0) {
      throw new Error("The server returned an invalid list.");
    }
    totalPages = data.totalPages;
    for (const item of data.items) items.set(item.id, item);
  }
  return [...items.values()];
}
