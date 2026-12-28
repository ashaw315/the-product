import { PageHeader } from "@/design";
import { getRoleModels, type RoleModel } from "@/lib/spine";
import { tally } from "@/lib/store";
import { ChoicePress } from "../../components/ChoicePress";
import { safe } from "../../components/record";
import styles from "../rebalance.module.css";

export const dynamic = "force-dynamic";

// Set the direction: a founder chooses one of four fixed directions. The
// choices are fixed, so the page takes no free text. The era's role model sits
// beside them, in its own tile.
const DIRECTIONS = [
  "Listen to more users",
  "Ship faster",
  "Explain every decision",
  "Reach more founders",
];

export default async function Direction() {
  const [initial, models] = await Promise.all([
    safe(() => tally("direction"), { total: 0, choices: {} }),
    safe(() => getRoleModels(), [] as RoleModel[]),
  ]);
  const current = models.slice().sort((a, b) => b.era - a.era)[0] ?? null;

  return (
    <main className={`pad app-page ${styles.direction}`} data-element="direction.page">
      <PageHeader
        data-element="direction.head"
        eyebrow="Direction"
        title="Where should the product go next?"
        lede="Choose one direction. Each press is counted, and the totals show which way founders are pressing."
      />
      <div className="cards">
        <div data-element="direction.choices">
          <ChoicePress data-element="direction.press" collection="direction" choices={DIRECTIONS} initial={initial} spaced />
        </div>
        <div className="plane" data-element="direction.role-model">
          <p className="label">Role model</p>
          <p className="heading">{current ? current.name : "No role model is set yet."}</p>
        </div>
      </div>
    </main>
  );
}
