"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Counts each page a visitor opens, for engagement: the page's path and
// nothing else, sent once per page.
export function CountVisit() {
  const path = usePathname();
  useEffect(() => {
    if (!path) return;
    const body = new Blob([path], { type: "text/plain" });
    if (navigator.sendBeacon?.("/api/hit", body)) return;
    fetch("/api/hit", { method: "POST", body: path, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
