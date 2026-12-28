import { PageHeader } from "@/design";
import { FindPages } from "../../components/FindPages";

// Find a page: one search box, directly under the headline, over every page of
// the app. A founder who knows the word they want types it and finds the page.
export default function Find() {
  return (
    <main className="pad app-page" data-element="find.page">
      <PageHeader data-element="find.head" eyebrow="Find" title="Find a page" />
      <FindPages />
    </main>
  );
}
