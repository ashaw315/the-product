import { describe, expect, it } from "vitest";
import { visitedPage } from "../lib/visits";

// Engagement counts one visit for each page a visitor opens: the page and the
// time, nothing about the visitor.

const browser = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15";

describe("counting a visit", () => {
  it("counts a visitor opening a page", () => {
    expect(visitedPage("/", browser, "visitor")).toBe("/");
    expect(visitedPage("/reading-order", browser, "visitor")).toBe("/reading-order");
    expect(visitedPage("/specs/2", browser, "visitor")).toBe("/specs/2");
  });

  it("does not count the loop recording a sprint", () => {
    expect(visitedPage("/", browser, "record")).toBeNull();
  });

  it("does not count crawlers or headless browsers", () => {
    expect(visitedPage("/", "Googlebot/2.1", "visitor")).toBeNull();
    expect(visitedPage("/", "Mozilla/5.0 HeadlessChrome/120", "visitor")).toBeNull();
    expect(visitedPage("/", null, "visitor")).toBeNull();
  });

  it("counts only a page's own path, never anything else sent", () => {
    for (const path of ["", "glossary", "/api/hit", "/archive/sprint-0001", "/?q=1", "/a b", "/x".repeat(50), 7, null]) {
      expect(visitedPage(path, browser, "visitor"), String(path)).toBeNull();
    }
  });
});
