import type { Metadata } from "next";
import Link from "next/link";
import { Archivo, Newsreader, Spline_Sans_Mono } from "next/font/google";
import { getSprintCount } from "@/lib/product-metrics";
import { hasAnnouncements } from "@/lib/spine";
import { MotionRoot, eraForSprint, eraVars, versionForSprint } from "@/design";
import "./globals.css";

// The house sans, variable on width (62 to 125) and weight (100 to 900).
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

// The serif companion, introduced in era 7.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
});

const mono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "the product",
  description: "The product, built in public, one sprint at a time.",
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
        <MotionRoot era={era.n}>
          <div className="frame">
            {/* The record pages (/evolution, /archive, /eras) stay live and are
                recorded every sprint, but are not linked from the nav. */}
            <nav className="nav">
              <Link href="/" className="brand">
                the product
              </Link>
              <Link href="/changelog">Changelog</Link>
              <Link href="/roadmap">Roadmap</Link>
              <Link href="/research">Research</Link>
              <Link href="/org">Company</Link>
              <Link href="/status">Status</Link>
              <span className="status-chip">
                <i aria-hidden="true" />
                Building
              </span>
            </nav>
            {children}
            <footer className="foot">
              <span className="foot-brand">the product</span>
              {/* The press page joins the footer once the company has
                  published its first release. */}
              {press ? <Link href="/press">Press</Link> : null}
              <span>
                Version {versionForSprint(sprint)} · {era.name}
              </span>
            </footer>
          </div>
        </MotionRoot>
      </body>
    </html>
  );
}
