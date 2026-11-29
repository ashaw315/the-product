import { test } from "node:test";
import assert from "node:assert/strict";
import { pageCount, printWhole, ONE_PAGE_MAX, TILE_HEIGHT } from "../lib/print.mjs";

const fakePdf = (pages) => Buffer.from("%PDF-1.4\n<< /Type /Pages /Count 9 >>\n" + "<< /Type /Page >>\n".repeat(pages));

// A page whose printed height runs `extra` px past what the screen measured.
function fakePage(docHeight, extra = 0) {
  const heights = [];
  return {
    heights,
    emulateMedia: async () => {},
    evaluate: async () => docHeight,
    pdf: async ({ height }) => {
      const h = parseInt(height, 10);
      heights.push(h);
      return fakePdf(h >= docHeight + extra ? 1 : 2);
    },
  };
}

test("pageCount counts pages, not the page tree", () => {
  assert.equal(pageCount(fakePdf(1)), 1);
  assert.equal(pageCount(fakePdf(5)), 5);
  assert.equal(pageCount(Buffer.from("no pages here")), 1);
});

test("a short page prints at least one screen tall", async () => {
  const page = fakePage(400);
  await printWhole(page, { width: 1280, minHeight: 900 });
  assert.deepEqual(page.heights, [900]);
});

test("a tall page prints cut to its height", async () => {
  const page = fakePage(3200);
  await printWhole(page, { width: 1280, minHeight: 900 });
  assert.deepEqual(page.heights, [3200]);
});

test("a print that spills onto a second sheet is printed taller", async () => {
  const page = fakePage(1532, 40);
  const pdf = await printWhole(page, { width: 1280, minHeight: 900 });
  assert.equal(pageCount(pdf), 1);
  assert.deepEqual(page.heights, [1532, 1652]);
});

test("a page past one sheet's limit is cut into tiles", async () => {
  const page = fakePage(ONE_PAGE_MAX + 1);
  await printWhole(page, { width: 1280, minHeight: 900 });
  assert.deepEqual(page.heights, [TILE_HEIGHT]);
});
