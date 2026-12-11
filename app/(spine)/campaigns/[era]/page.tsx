import { notFound } from "next/navigation";
import { PageHeader, Row, Rows, Section } from "@/design";
import { getCampaigns } from "@/lib/spine";
import { Placement, posterAddress } from "../../../components/Poster";

export const dynamic = "force-dynamic";

// One era's campaign: its category, why Brand named it, and the poster in
// its setting, with what the poster says and where its code leads.
export default async function Campaign({ params }: { params: Promise<{ era: string }> }) {
  const { era } = await params;
  const n = Number(era);
  if (!Number.isInteger(n)) notFound();
  const campaign = (await getCampaigns()).find((c) => c.era === n);
  if (!campaign) notFound();

  return (
    <main className="pad">
      <PageHeader eyebrow={`Campaign · Era ${campaign.era}`} title={campaign.category} lede={campaign.category_reason} />
      <Section>
        <Placement campaign={campaign} />
      </Section>
      <Section title="The poster">
        <Rows>
          <Row meta="Headline" title={campaign.headline} />
          <Row meta="Line" title={campaign.line} />
          <Row meta="Setting" title={campaign.placement} />
          <Row meta="Code" title={posterAddress(campaign.url)}>
            <p className="mono">{campaign.url}</p>
          </Row>
        </Rows>
      </Section>
    </main>
  );
}
