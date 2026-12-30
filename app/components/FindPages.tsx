"use client";

import { useState, type ReactNode } from "react";
import { Empty, Row, Rows } from "@/design";
import { APP_PAGES, type AppPage } from "./app-pages";

// Find a page: a search box that filters every page of the app as the visitor
// types. The filter runs in the browser; nothing typed is sent anywhere.

/** The pages whose title or description has the word typed, in the order listed. */
export function pagesMatching(query: string, pages: AppPage[] = APP_PAGES): AppPage[] {
  const q = query.trim().toLowerCase();
  if (!q) return pages;
  return pages.filter((p) => `${p.title} ${p.description}`.toLowerCase().includes(q));
}

// The matched word, set in the accent's label style, wherever it sits in a title.
function Matched({ text, query }: { text: string; query: string }): ReactNode {
  const q = query.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="label">{text.slice(at, at + q.length)}</span>
      {text.slice(at + q.length)}
    </>
  );
}

export function FindPages({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const results = pagesMatching(query);

  return (
    <div data-element="find.search">
      <div className="plane">
        <input
          type="search"
          aria-label="Find a page"
          placeholder="Type a word"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          data-element="find.field"
        />
      </div>
      {results.length ? (
        <Rows data-element="find.results">
          {results.map((p) => (
            <Row
              key={p.slug}
              data-element={`find.page-${p.slug}`}
              title={<Matched text={p.title} query={query} />}
              href={p.href}
            >
              {p.description}
            </Row>
          ))}
        </Rows>
      ) : (
        <Empty data-element="find.empty" title="No page has that word. Try another." />
      )}
    </div>
  );
}
