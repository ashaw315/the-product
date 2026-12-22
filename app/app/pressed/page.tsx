import { PageHeader, Row, Rows, Empty } from "@/design";
import declared from "@/app/collections.json";
import { getEngagement } from "@/lib/product-metrics";
import { tally } from "@/lib/store";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// Most pressed: where people press, each feature's collection in the feature
// store, largest first. Presses are kept apart from visits, which count each
// page a visitor opens; the difference is said in one sentence beside them.
export default async function Pressed() {
  const [features, visits] = await Promise.all([
    Promise.all(
      Object.entries(declared.collections).map(async ([name, c]) => ({
        name,
        label: c.label ?? name,
        presses: (await safe(() => tally(name), { total: 0 })).total,
      })),
    ),
    safe(() => getEngagement(), 0),
  ]);
  const ranked = features.slice().sort((a, b) => b.presses - a.presses || a.label.localeCompare(b.label));
  const total = ranked.reduce((sum, f) => sum + f.presses, 0);

  return (
    <main className="pad app-page" data-element="pressed.page">
      <PageHeader
        data-element="pressed.head"
        eyebrow="Most pressed"
        title="Where people press"
        lede={`${total} ${total === 1 ? "press" : "presses"} in all, against ${visits} ${visits === 1 ? "visit" : "visits"}. A press is one choice on a feature; a visit is one page a person opens.`}
      />
      {total === 0 ? <Empty data-element="pressed.empty" title="No one has pressed anything yet." /> : null}
      <Rows data-element="pressed.list">
        {ranked.map((f, i) => (
          <Row
            key={f.name}
            data-element={`pressed.${f.name}`}
            title={<span className={i === 0 ? "heading" : undefined}>{f.label}</span>}
            aside={<span className="mono">{f.presses}</span>}
          />
        ))}
      </Rows>
    </main>
  );
}
