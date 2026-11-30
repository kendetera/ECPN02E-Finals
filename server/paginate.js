// Report paging: ?page=1&page_size=25. Returns one page plus the totals a pager needs.
export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

export function paginate(rows, query = {}, summary) {
  const size = Math.min(MAX_PAGE_SIZE, Math.max(1, Number.parseInt(query.page_size, 10) || DEFAULT_PAGE_SIZE));
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(query.page, 10) || 1)); // out of range snaps to the nearest page
  return {
    rows: rows.slice((page - 1) * size, page * size),
    total,
    page,
    page_size: size,
    pages,
    ...(summary ? { summary } : {}),
  };
}
