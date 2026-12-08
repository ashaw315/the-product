import { PageHeader, Section } from "@/design";
import { BackToStart } from "../components/BackToStart";
import { NewPagesNav } from "../components/NewPagesNav";
import { ReachTable } from "../components/ReachTable";
import { STAMPS } from "../components/stamps";

export const dynamic = "force-dynamic";

// The stamps legend: each stamp the product wears, what it means and where it
// appears, then how far each one reaches through the plan.
export default async function Stamps() {
  return (
    <main className="pad" data-element="stamps.page">
      <NewPagesNav current="/stamps" page="stamps" />
      <PageHeader
        eyebrow="Stamps"
        title="What each stamp means."
        lede="The homepage marks its work with four stamps. Here is what each one says, and where to find it."
      />
      <Section>
        <dl data-element="stamps.legend" className="key-terms">
          {STAMPS.map((s) => (
            <div key={s.slug} data-element={`stamps.legend.${s.slug}`}>
              <dt>{s.name}</dt>
              <dd>{s.meaning}</dd>
              <dd className="key-where">{s.page}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Reach" lede="How far each stamp has travelled through the plan.">
        {await ReachTable()}
      </Section>
      <BackToStart page="stamps" />
    </main>
  );
}
