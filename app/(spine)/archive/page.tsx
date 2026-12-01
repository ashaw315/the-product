import type { Metadata } from "next";
import { Slider } from "./Slider";

// A record page: live and recorded every sprint, kept off the nav and out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// /archive — every version of every page, one frozen copy a sprint, with a
// slider to move a page through its sprints.
export default function Archive() {
  return (
    <main className="pad">
      <h1 className="heading rise">archive</h1>
      <p className="label rise" style={{ marginTop: "0.75rem" }}>
        every page, as it stood at the end of each sprint
      </p>
      <Slider />
    </main>
  );
}
