// The parts of the product. Every page is built from these, the same way the
// marks are placed: a page composes the parts and never restyles them. Each
// part passes its remaining props (a data-element id, an aria label) through
// to its outer element, so a page can name and label what it places.
import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type Rest<T extends keyof React.JSX.IntrinsicElements> = Omit<ComponentPropsWithoutRef<T>, "title" | "children">;

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

/** The head of a page: a short eyebrow, the page title set large, and one lede.
 * A page that sets its own title passes it as children instead. */
export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
  className,
  ...rest
}: { eyebrow?: ReactNode; title?: ReactNode; lede?: ReactNode; children?: ReactNode } & Rest<"header">) {
  return (
    <header className={cx("page-head", className)} {...rest}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      {title ? <h1 className="declarative">{title}</h1> : null}
      {lede ? <p className="lede">{lede}</p> : null}
      {children}
    </header>
  );
}

/** One scene of a page: one headline, an optional lede, then its parts. */
export function Section({
  eyebrow,
  title,
  lede,
  children,
  className,
  ...rest
}: { eyebrow?: ReactNode; title?: ReactNode; lede?: ReactNode; children?: ReactNode } & Rest<"section">) {
  return (
    <section className={cx("section", className)} {...rest}>
      {eyebrow || title || lede ? (
        <div className="section-head">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          {title ? <h2 className="heading">{title}</h2> : null}
          {lede ? <p className="lede">{lede}</p> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** A row of figures. Holds <Figure>s. */
export function Figures({ children, className, ...rest }: { children?: ReactNode } & Rest<"div">) {
  return (
    <div className={cx("figures", className)} {...rest}>
      {children}
    </div>
  );
}

/** One live figure: the value set large, its label, and an optional note. */
export function Figure({
  value,
  label,
  note,
  className,
  ...rest
}: { value: ReactNode; label: ReactNode; note?: ReactNode } & Rest<"div">) {
  return (
    <div className={cx("figure", className)} {...rest}>
      <p className="figure-value">{value}</p>
      <div>
        <p className="figure-label">{label}</p>
        {note ? <p className="figure-note">{note}</p> : null}
      </div>
    </div>
  );
}

/** A grid of cards. Holds <Card>s. */
export function Cards({ children, className, ...rest }: { children?: ReactNode } & Rest<"div">) {
  return (
    <div className={cx("cards", className)} {...rest}>
      {children}
    </div>
  );
}

/** One card: an eyebrow, a title, its body, and an optional foot. */
export function Card({
  eyebrow,
  title,
  children,
  foot,
  className,
  ...rest
}: { eyebrow?: ReactNode; title: ReactNode; children?: ReactNode; foot?: ReactNode } & Rest<"article">) {
  return (
    <article className={cx("card", className)} {...rest}>
      {eyebrow ? <p className="card-eyebrow">{eyebrow}</p> : null}
      <h3 className="card-title">{title}</h3>
      {children ? <div className="card-body">{children}</div> : null}
      {foot ? <div className="card-foot">{foot}</div> : null}
    </article>
  );
}

/** A list of rows, each separated by a hairline. Holds <Row>s. */
export function Rows({ children, className, ...rest }: { children?: ReactNode } & Rest<"div">) {
  return (
    <div className={cx("rows", className)} {...rest}>
      {children}
    </div>
  );
}

/** One row: a figure or date at the left, a title and body, and an aside. */
export function Row({
  meta,
  title,
  href,
  aside,
  children,
  className,
  ...rest
}: {
  meta?: ReactNode;
  title: ReactNode;
  href?: string;
  aside?: ReactNode;
  children?: ReactNode;
} & Rest<"article">) {
  return (
    <article className={cx("row", meta == null && "row-plain", className)} {...rest}>
      {meta == null ? null : <p className="row-meta">{meta}</p>}
      <div>
        <h3 className="row-title">{href ? <Link href={href}>{title}</Link> : title}</h3>
        {children ? <div className="row-body">{children}</div> : null}
      </div>
      {aside ? <div className="row-aside">{aside}</div> : <span />}
    </article>
  );
}

export type BadgeTone = "quiet" | "live" | "done" | "warn";

/** A small status pill with a solid dot. */
export function Badge({ tone = "quiet", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={cx("badge", tone !== "quiet" && `badge-${tone}`)}>
      <i aria-hidden="true" />
      {children}
    </span>
  );
}

/** What shows when a list has nothing in it yet. */
export function Empty({
  title,
  children,
  className,
  ...rest
}: { title: ReactNode; children?: ReactNode } & Rest<"div">) {
  return (
    <div className={cx("empty", className)} {...rest}>
      <p className="empty-title">{title}</p>
      {children ? <p className="empty-body">{children}</p> : null}
    </div>
  );
}

/** A plain onward link with the era's arrow. */
export function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="more">
      {children}
    </Link>
  );
}

/** A date as the product writes it: "December 8, 2026", in New York time. */
/** A short date for tight columns: "Dec 8". */
export function shortDate(at: string | Date): string {
  return new Date(at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/New_York",
  });
}

export function longDate(at: string | Date): string {
  return new Date(at).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });
}
