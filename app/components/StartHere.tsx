import Link from "next/link";

// The start here strip: the one next step for a new visitor. The main link is a
// solid button in the ink color, which passes 7:1 on the ground. The other
// links sit beside it as plain onward links.
export function StartHere() {
  return (
    <section data-element="home.start" aria-labelledby="home-start-heading" className="start">
      <h2 id="home-start-heading" className="start-title">
        Start here
      </h2>
      <div className="start-links">
        <Link href="/reading-order" data-action="start" className="button">
          Read the reading order
        </Link>
        <Link href="/glossary" className="more">
          Open the glossary
        </Link>
        <Link href="/first-visit" className="more">
          What the product is
        </Link>
      </div>
    </section>
  );
}
