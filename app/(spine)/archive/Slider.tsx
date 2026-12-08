"use client";

import { useEffect, useMemo, useState } from "react";

type Manifest = {
  version: number;
  pilot?: { week: number; era: number; routes: Record<string, string> }[];
  sprints: { sprint: number; era: number; routes: Record<string, string> }[];
};

type Version = { key: string; label: string; routes: Record<string, string> };

// Every recorded week in order: the pilot's two weeks, then each sprint.
function versionsOf(manifest: Manifest | null): Version[] {
  const pilot = (manifest?.pilot ?? []).map((p) => ({ key: `pilot-${p.week}`, label: `pilot, week ${p.week}`, routes: p.routes }));
  const sprints = (manifest?.sprints ?? []).map((s) => ({ key: `sprint-${s.sprint}`, label: `sprint ${s.sprint} · era ${s.era}`, routes: s.routes }));
  return [...pilot, ...sprints];
}

// Scrubs one page through every week it exists in. The frozen copies are
// static files, so moving the slider never touches the database.
export function Slider() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [failed, setFailed] = useState(false);
  const [route, setRoute] = useState("/");
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    fetch("/archive/manifest.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((m: Manifest) => setManifest(m))
      .catch(() => setFailed(true));
  }, []);

  const all = useMemo(() => versionsOf(manifest), [manifest]);
  const routes = useMemo(() => [...new Set(all.flatMap((v) => Object.keys(v.routes)))].sort(), [all]);
  const versions = useMemo(() => all.filter((v) => v.routes[route]), [all, route]);
  const at = versions.length ? versions[Math.min(index ?? versions.length - 1, versions.length - 1)] : null;

  if (failed) {
    return (
      <p className="prose" style={{ marginTop: "2rem", color: "var(--ink-30)" }}>
        the archive could not be opened just now.
      </p>
    );
  }
  if (!manifest) return null;
  if (!all.length) {
    return (
      <p className="prose" style={{ marginTop: "2rem", color: "var(--ink-30)" }}>
        the archive begins with the first recorded sprint.
      </p>
    );
  }

  return (
    <div className="rise" style={{ marginTop: "2.5rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.5rem" }}>
        <label className="label" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          page
          <select
            value={route}
            onChange={(e) => {
              setRoute(e.target.value);
              setIndex(null);
            }}
            className="mono"
          >
            {routes.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        {at && (
          <p className="label">{at.label}</p>
        )}
      </div>
      {versions.length > 1 && (
        <input
          type="range"
          aria-label="week"
          min={0}
          max={versions.length - 1}
          value={Math.min(index ?? versions.length - 1, versions.length - 1)}
          onChange={(e) => setIndex(Number(e.target.value))}
          style={{ width: "100%", accentColor: "var(--era-accent)" }}
        />
      )}
      {at && (
        <>
          <div style={{ border: "1.5px solid var(--ink)", background: "var(--paper)", height: "75vh", overflow: "hidden" }}>
            <iframe
              key={at.routes[route]}
              src={at.routes[route]}
              title={`${route}, ${at.label}`}
              style={{ width: "100%", height: "100%", border: 0, display: "block" }}
            />
          </div>
          <a className="label" href={at.routes[route]}>
            open this version
          </a>
        </>
      )}
    </div>
  );
}
