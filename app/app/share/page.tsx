import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { ShareLinks } from "../../components/ShareLinks";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Share this page: copy the address of any page the product has, to show someone
// else. Nothing is sent to an outside service; the copy stays on the visitor's
// own device, and the count of copies is kept by page.
export default async function Share() {
  const initial = await safe(() => tally("share"), { total: 0, choices: {} });

  return (
    <main className="pad app-page" data-element="share.page">
      <PageHeader data-element="share.head" eyebrow="Share" title="Copy a page's address" />
      <ShareLinks data-element="share.list" initial={initial} />
    </main>
  );
}
