"use client";

import Link from "next/link";
import { useState } from "react";
import { APP_PAGES, type AppPage } from "./app-pages";

// The pages whose title or description has the query's words in it. An empty
// query matches every page. Nothing is sent anywhere: the search runs here.
export function matchPages(query: string, pages: AppPage[] = APP_PAGES): AppPage[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return pages;
  return pages.filter((p) => {
    const text = `${p.title} ${p.description}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

export function FindPage({ initialQuery = "", "data-element": element }: { initialQuery?: string; "data-element"?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const matches = matchPages(query);

  return (
    <div data-element={element}>
      <input
        type="search"
        className="find-input"
        data-element="find.search"
        aria-label="Search the pages"
        placeholder="Search the pages"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {matches.length ? (
        <ul className="rows" data-element="find.results">
          {matches.map((p) => (
            <li key={p.href} className="row row-plain" data-element={`find.page-${p.href.replace(/\//g, "-").replace(/^-/, "")}`}>
              <h3 className="row-title">
                <Link href={p.href}>{p.title}</Link>
              </h3>
              <div className="row-body">{p.description}</div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lede" data-element="find.empty">
          No page matches “{query.trim()}”.
        </p>
      )}
    </div>
  );
}
