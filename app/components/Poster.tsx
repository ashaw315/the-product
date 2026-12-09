import type { CSSProperties } from "react";
import { ERAS, eraVars } from "@/design/eras";
import { qr, qrPath } from "@/lib/qr";
import type { Campaign } from "@/lib/spine";

// An era's out-of-home poster, set in that era's own design: the category
// Brand named, the poster's headline and line, the product's name and
// address, and a code that opens the homepage with the campaign's tags.

const QUIET = 4;

function luminance(hex: string): number {
  const v = hex.replace("#", "");
  const full = v.length === 3 ? v.split("").map((c) => c + c).join("") : v;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** The address a person reads on the poster: the site, without its tags. */
export const posterAddress = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/?\?.*$/, "").replace(/\/$/, "");

export function Poster({ campaign }: { campaign: Campaign }) {
  const era = ERAS[Math.min(13, Math.max(1, campaign.era)) - 1];
  const p = era.palette;
  // The code is always dark on light, whatever the era's colors, so any
  // phone's camera reads it.
  const [light, dark] = luminance(p.ground) >= luminance(p.ink) ? [p.ground, p.ink] : [p.ink, p.ground];
  const code = qr(campaign.url);
  const n = code.size + QUIET * 2;
  const address = posterAddress(campaign.url);

  return (
    <div className="poster" style={eraVars(era) as CSSProperties}>
      <p className="poster-category">{campaign.category}</p>
      <div className="poster-body">
        <h2 className="poster-headline">{campaign.headline}</h2>
        <p className="poster-line">{campaign.line}</p>
      </div>
      <div className="poster-foot">
        <div>
          <p className="poster-mark">the product</p>
          <p className="poster-address">{address}</p>
        </div>
        <svg
          className="poster-code"
          viewBox={`0 0 ${n} ${n}`}
          role="img"
          aria-label={`A code that opens ${address}`}
          shapeRendering="crispEdges"
        >
          <rect width={n} height={n} fill={light} />
          <path d={qrPath(code, QUIET)} fill={dark} />
        </svg>
      </div>
    </div>
  );
}

/** The poster shown in its setting: framed on a tiled station wall. */
export function Placement({ campaign }: { campaign: Campaign }) {
  return (
    <figure className="placement">
      <div className="placement-wall">
        <div className="placement-frame">
          <Poster campaign={campaign} />
        </div>
      </div>
      <figcaption className="placement-caption">
        {campaign.placement} · Era {campaign.era} campaign · Designed in Sprint {campaign.sprint_number}
      </figcaption>
    </figure>
  );
}
