/** Page numbers to offer, with null marking a gap: 1 … 4 5 6 … 20. */
export function pageList(page: number, pageCount: number): (number | null)[] {
  const wanted = [1, page - 1, page, page + 1, pageCount];
  // Near either end, keep the row the same length so buttons do not shift.
  if (page <= 3) wanted.push(2, 3, 4);
  if (page >= pageCount - 2) wanted.push(pageCount - 3, pageCount - 2, pageCount - 1);
  const pages = [...new Set(wanted)].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);

  return pages.flatMap((current, index) => {
    const skipped = index === 0 ? 0 : current - pages[index - 1] - 1;
    if (skipped === 0) return [current];
    // A gap hiding a single page is no shorter than the page itself.
    return skipped === 1 ? [current - 1, current] : [null, current];
  });
}
