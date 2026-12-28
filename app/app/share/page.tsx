import { PageHeader } from "@/design";
import { tally } from "@/lib/store";
import { ShareLinks } from "../../components/ShareLinks";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Share this page: a copy-link button for each recorded page. The count of
// copies per page is read from the share collection.
export default async function Share() {
  const initial = await safe(() => tally("share"), { total: 0, choices: {} });

  return (
    <main className="pad app-page" data-element="share.page">
      <PageHeader
        data-element="share.head"
        eyebrow="Share"
        title="Copy a page's link"
        lede="Copy the address of any page and send it on. Nothing is sent anywhere else."
      />
      <ShareLinks initial={initial} />
    </main>
  );
}
