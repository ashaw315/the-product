// Prints a page to a PDF the way the book keeps it: one sheet cut to the
// page's own height, so nothing sits stranded at the bottom of a tall sheet.
//
// The page is laid out for the screen first, since the book shows the site as
// it is seen. Printing can still come out a little taller than the screen
// measured (fonts and wrapping differ slightly), which would push the footer
// onto a second sheet, so the sheet is printed, its sheets counted, and the
// height raised until it holds the page on one. Past what one PDF page can
// hold (200in), the page is cut into tiles instead.

export const ONE_PAGE_MAX = 19000; // px
export const TILE_HEIGHT = 4000; // px
const GROW = 120; // px added each time a print spills
const TRIES = 6;

// The number of pages in a PDF Chromium printed.
export function pageCount(pdf) {
  const n = (Buffer.from(pdf).toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  return n || 1;
}

export async function printWhole(page, { width, minHeight }) {
  await page.emulateMedia({ media: "screen" });
  const docHeight = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight));
  const print = (height) =>
    page.pdf({ width: `${width}px`, height: `${height}px`, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  if (docHeight > ONE_PAGE_MAX) return print(TILE_HEIGHT);
  let height = Math.max(minHeight, docHeight);
  let pdf = await print(height);
  for (let i = 1; i < TRIES && pageCount(pdf) > 1 && height + GROW <= ONE_PAGE_MAX; i++) {
    height += GROW;
    pdf = await print(height);
  }
  return pdf;
}
