import { PageHeader } from "@/design";
import { FindPage } from "../../components/FindPage";

export const dynamic = "force-dynamic";

// Find a page: one search box over every page of the app, matched by a word as
// it is typed. The list needs no record, so it works with nothing else loaded.
export default function Find() {
  return (
    <main className="pad app-page" data-element="find.page">
      <PageHeader data-element="find.head" eyebrow="Find a page" title="Where is it?" lede="Type a word from the page's name or what it is for." />
      <div className="section">
        <FindPage data-element="find.box" />
      </div>
    </main>
  );
}
