import Link from "next/link";

// The press highlight: a solid band that brings the press section forward. It
// links to the section by its anchor on the homepage.
export function PressHighlight() {
  return (
    <section data-element="home.press.highlight" aria-label="The press" className="band">
      <p className="band-copy">Press to count, and see what a press adds.</p>
      <Link href="#press" className="more">
        Go to the press
      </Link>
    </section>
  );
}
