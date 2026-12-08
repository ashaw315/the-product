"use client";

import { useEffect, useId, useState } from "react";
import { Section } from "@/design/parts";

// Diagram theme: flat ink on paper, no rounded corners or drop shadows.
const THEME = {
  startOnLoad: false,
  securityLevel: "loose" as const,
  theme: "base" as const,
  fontFamily: "var(--font-body), Helvetica, sans-serif",
  themeVariables: {
    background: "#faf9f5",
    primaryColor: "#faf9f5",
    primaryTextColor: "#16140f",
    primaryBorderColor: "#16140f",
    lineColor: "#16140f",
    secondaryColor: "#ffc400",
    tertiaryColor: "#1f3fd6",
    fontSize: "14px",
  },
};

// The planner sometimes stores line breaks as a backslash and an "n". Mermaid
// reads that as one long line and fails, so turn them back into real breaks.
export function normalizeChart(chart: string): string {
  const text = chart.trim();
  return text.includes("\n") ? text : text.replace(/\\n/g, "\n");
}

// With a title, the diagram is its own section of the page, and the section
// appears only once the diagram has drawn: a diagram that fails, or hasn't
// drawn yet, never leaves a heading with nothing under it.
export default function Mermaid({ chart, caption, title }: { chart: string; caption?: string | null; title?: string }) {
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Dynamic import keeps mermaid (which needs the DOM) off the server.
    import("mermaid")
      .then(async ({ default: mermaid }) => {
        mermaid.initialize({ ...THEME, suppressErrorRendering: true });
        const text = normalizeChart(chart);
        // Check the chart first, so an invalid one never reaches render().
        if (!(await mermaid.parse(text, { suppressErrors: true }))) throw new Error("invalid chart");
        const { svg } = await mermaid.render(`m-${id}`, text);
        if (!cancelled) setSvg(svg);
      })
      .catch(() => {
        // The PM occasionally emits invalid Mermaid. Fail quietly and never break
        // the page: show nothing, and clear any error box Mermaid left behind.
        document.getElementById(`m-${id}`)?.remove();
        document.getElementById(`dm-${id}`)?.remove();
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [chart, id]);

  if (failed || !chart || !svg) return null;

  const drawn = (
    <>
      <div
        className="rise"
        style={{ overflowX: "auto", padding: "1rem 0" }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {caption ? (
        <p className="label" style={{ marginTop: "0.25rem" }}>
          {caption}
        </p>
      ) : null}
    </>
  );
  return title ? <Section title={title}>{drawn}</Section> : drawn;
}
