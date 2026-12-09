import { Empty, More, PageHeader, Section } from "@/design";
import { getCampaigns } from "@/lib/spine";
import { Placement } from "../../components/Poster";

export const dynamic = "force-dynamic";

// Every era's campaign, the newest first: the category Brand named for the
// product and the era's poster, shown in its setting.
export default async function Campaigns() {
  const campaigns = (await getCampaigns()).slice().reverse();

  return (
    <main className="pad">
      <PageHeader
        eyebrow="Campaigns"
        title="A new category, every era."
        lede="At the start of each era, Brand names the category the product leads and designs one poster for it."
      />
      {campaigns.length ? (
        <div className="campaigns">
          {campaigns.map((c) => (
            <Section key={c.era} eyebrow={`Era ${c.era} · Sprint ${c.sprint_number}`} title={c.category} lede={c.category_reason}>
              <Placement campaign={c} />
              <More href={`/campaigns/${c.era}`}>The era {c.era} campaign</More>
            </Section>
          ))}
        </div>
      ) : (
        <Empty title="No campaign yet.">Brand names the product&apos;s first category when Sprint 1 is planned.</Empty>
      )}
    </main>
  );
}
