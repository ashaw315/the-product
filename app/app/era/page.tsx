import Link from "next/link";
import { Card, Cards, Empty, PageHeader, eraForSprint } from "@/design";
import { getRoleModels, type RoleModel } from "@/lib/spine";
import { safe } from "../../components/record";

export const dynamic = "force-dynamic";

// This era in plain words: the role model the era's departments chose, its
// mission and its three practices, as the record gives them. Nothing here is
// written by hand: the names and words are the record's own.
export default async function Era() {
  const models = await safe(() => getRoleModels(), [] as RoleModel[]);
  const model = models.slice().sort((a, b) => b.era - a.era)[0] ?? null;
  const era = eraForSprint(model?.sprint_number ?? 0);

  return (
    <main className="pad app-page" data-element="era.page">
      <PageHeader
        data-element="era.head"
        eyebrow={`Version ${era.n} · ${era.name}`}
        title="This era, in plain words"
      />
      {model ? (
        <>
          <p className="label" data-element="era.role-model">
            Role model: {model.name}
          </p>
          <div className="section">
            <div className="plane" data-element="era.mission">
              <p className="label">Mission</p>
              <p className="heading">{model.mission}</p>
            </div>
          </div>
          <Cards data-element="era.practices">
            {model.practices.map((p, i) => (
              <Card
                key={`${i}-${p}`}
                data-element={`era.practice-${i + 1}`}
                eyebrow={`Practice ${i + 1}`}
                title={p}
                foot={
                  <Link href="/app" className="more">
                    See it in the product
                  </Link>
                }
              />
            ))}
          </Cards>
        </>
      ) : (
        <Empty data-element="era.role-model" title="The role model is not chosen yet." />
      )}
      <div className="section">
        <p className="label">
          The product&apos;s <Link href="/app/core">core</Link> is the one sentence this era is built on.
        </p>
      </div>
    </main>
  );
}
