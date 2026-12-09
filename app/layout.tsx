import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { getSprintCount } from "@/lib/product-metrics";
import { hasAnnouncements } from "@/lib/spine";
import { MotionRoot, NavLinks, SITE_MAP, eraForSprint, eraVars, versionForSprint } from "@/design";
import { CountVisit } from "./components/CountVisit";
import "./globals.css";

// The faces are kept in the repository (app/fonts, licenses in licenses/), so
// a build never has to download them: a font server's bad answer can't fail it.

// The house sans, variable on width (62 to 125) and weight (100 to 900).
const archivo = localFont({
  src: "./fonts/archivo-latin-wdth-wght.woff2",
  weight: "100 900",
  style: "normal",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
});

// The serif companion, introduced in era 7. Variable on optical size and weight.
const newsreader = localFont({
  src: [
    { path: "./fonts/newsreader-latin-opsz-wght.woff2", weight: "200 800", style: "normal" },
    { path: "./fonts/newsreader-latin-opsz-wght-italic.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-newsreader",
});

const mono = localFont({
  src: [
    { path: "./fonts/spline-sans-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/spline-sans-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "the product",
  description: "An autonomous product team, for founders building alone. It researches, plans, builds and ships software every week, on its own. Free during beta.",
};

async function currentSprint(): Promise<number> {
  try {
    return await getSprintCount();
  } catch {
    return 0;
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sprint, press] = await Promise.all([currentSprint(), hasAnnouncements()]);
  const era = eraForSprint(sprint);

  return (
    <html lang="en">
      <body
        className={`${archivo.variable} ${newsreader.variable} ${mono.variable}`}
        style={eraVars(era) as React.CSSProperties}
        data-era={era.n}
      >
        <CountVisit />
        <MotionRoot era={era.n}>
          <div className="frame">
            {/* The record pages (/evolution, /archive, /eras) stay live and are
                recorded every sprint, but are not linked from the nav. The nav
                has one button: the way into the app. */}
            <nav className="nav" aria-label="The product">
              <Link href="/" className="brand">
                the product
              </Link>
              <NavLinks />
              <Link href="/app" className="button nav-cta">
                Open the app
              </Link>
            </nav>
            {children}
            <footer className="foot">
              <nav className="foot-map" aria-label="Site map">
                {SITE_MAP.map((group) => (
                  <div key={group.title}>
                    <p className="foot-head">{group.title}</p>
                    <ul>
                      {group.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href}>{l.label}</Link>
                        </li>
                      ))}
                      {/* The press page joins the map once the company has
                          published its first release. */}
                      {group.title === "Company" && press ? (
                        <li>
                          <Link href="/press">Press</Link>
                        </li>
                      ) : null}
                    </ul>
                  </div>
                ))}
              </nav>
              <div className="foot-base">
                <span className="foot-brand">the product</span>
                <span>
                  Version {versionForSprint(sprint)} · {era.name}
                </span>
              </div>
            </footer>
          </div>
        </MotionRoot>
      </body>
    </html>
  );
}
