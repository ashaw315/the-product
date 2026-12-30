import { Card, Cards, ERAS, Empty, PageHeader } from "@/design";
import { getRoleModels, type RoleModel } from "@/lib/spine";
import { safe } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// This era in plain words: the era's role model, its mission and its three
// practices, exactly as the record gives them. Nothing is added to them.
export default async function Era() {
  const models = await safe(() => getRoleModels(), [] as RoleModel[]);
  const current = models.slice().sort((a, b) => b.era - a.era)[0] ?? null;
  const eraName = current ? (ERAS.find((e) => e.n === current.era)?.name ?? `Era ${current.era}`) : null;
  const practices = current?.practices ?? [];

  return (
    <main className={`pad app-page ${styles.era}`} data-element="era.page">
      <PageHeader
        data-element="era.head"
        eyebrow="This era"
        title={eraName ?? "The era is not set yet."}
      />
      {current ? (
        <>
          <div className="plane" data-element="era.role-model">
            <p className="label">Role model</p>
            <p className="heading">{current.name}</p>
            <p className="heading">{current.mission}</p>
          </div>
          <Cards data-element="era.practices">
            {practices.slice(0, 3).map((practice, i) => (
              <Card key={i} data-element={`era.practice-${i + 1}`} eyebrow={`Practice ${i + 1}`} title={practice} />
            ))}
          </Cards>
        </>
      ) : (
        <Empty data-element="era.empty" title="No role model is on record yet." />
      )}
    </main>
  );
}
