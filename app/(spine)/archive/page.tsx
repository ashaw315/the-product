import type { Metadata } from "next";
import { PageHeader } from "@/design/parts";
import { Slider } from "./Slider";

// A record page: live and recorded every sprint, kept off the nav and out of search.
export const metadata: Metadata = { robots: { index: false, follow: false } };

// /archive — every version of every page, one frozen copy a sprint, with a
// slider to move a page through its sprints.
export default function Archive() {
  return (
    <main className="pad">
      <PageHeader
        eyebrow="Archive"
        title="Every page, as it stood."
        lede="One copy of each page at the end of every sprint. Move the slider to step through them."
      />
      <Slider />
    </main>
  );
}
