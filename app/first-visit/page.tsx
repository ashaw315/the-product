import { Reveal, Scene } from "@/design";
import { NewPagesNav } from "../components/NewPagesNav";

// The first visit page: three sentences for a new visitor. Each sentence sits in
// its own beat, flush to one column, so the product is taken in one idea at a time.
export default function FirstVisit() {
  return (
    <main className="pad" data-element="first-visit.page">
      <NewPagesNav current="/first-visit" page="first-visit" />
      <Scene>
        <Reveal>
          <h1 className="heading" style={{ margin: 0, color: "var(--era-ink)" }}>
            First visit
          </h1>
          <div
            data-element="first-visit.body"
            style={{ maxWidth: "40rem", margin: "var(--space) 0 0", display: "grid", rowGap: "calc(var(--space) * 0.75)" }}
          >
            <p style={{ margin: 0, color: "var(--era-ink)" }}>
              The product is a public web application that shows its own usage and its own construction.
            </p>
            <p style={{ margin: 0, color: "var(--era-ink)" }}>
              It is for anyone who wants to see how a product is built, one sprint at a time.
            </p>
            <p style={{ margin: 0, color: "var(--era-ink)" }}>
              No login or account is needed, and every visitor is counted as the user.
            </p>
          </div>
        </Reveal>
      </Scene>
    </main>
  );
}
