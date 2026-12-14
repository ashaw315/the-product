import { PageHeader } from "@/design";
import { getTestsPassing } from "@/lib/product-metrics";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// The product's tests on record: how many of them pass, as one large number and
// one sentence. Nothing else on the screen.
export default async function Tests() {
  const passing = await safe(() => getTestsPassing(), null);
  const share = typeof passing === "number" && Number.isFinite(passing) ? Math.round(passing) : null;

  if (share === null) {
    return (
      <main className="pad app-page" data-element="tests.page">
        <PageHeader data-element="tests.head" eyebrow="Tests" title="No tests on record yet." />
      </main>
    );
  }

  return (
    <main className="pad app-page" data-element="tests.page">
      <PageHeader
        data-element="tests.head"
        eyebrow="Tests"
        title={<span data-element="tests.value" className="value">{`${share}%`}</span>}
        lede={`${share}% of the product's tests pass on the latest build.`}
      />
    </main>
  );
}
