import { Empty, PageHeader, Reversal, type Department } from "@/design";
import { getUpdates, type Update } from "@/lib/spine";
import { safe } from "../../components/record";
import { updateWords } from "../../components/updates";

export const dynamic = "force-dynamic";

// The record of change: every update placed over an earlier decision, newest
// first. Each update sits as a patch at the full column width, with the
// original it replaced beneath it, so the layering reads the same way each time.
// Each shows the words it placed, never the ticket's instructions.
const TEAMS: Department[] = ["Essence", "Growth", "Brand"];

// The page a replaced element sits on, named the way a visitor knows it.
function pageOf(elementId: string): string {
  const head = elementId.split(".")[0];
  if (head === "home") return "Home";
  if (head === "app") return "The product";
  return head.charAt(0).toUpperCase() + head.slice(1);
}

export default async function Updates() {
  const updates = (await safe(() => getUpdates(), [] as Update[]))
    .slice()
    .sort((a, b) => b.sprint_number - a.sprint_number);

  return (
    <main className="pad app-page" data-element="updates.page">
      <PageHeader data-element="updates.head" eyebrow="Updates" title="What changed, and what it replaced" />
      {updates.length ? (
        <div data-element="updates.list">
          {updates.map((u, i) => (
            <div key={`${u.sprint_number}-${u.element_id}-${i}`} data-element={`updates.sprint-${u.sprint_number}`}>
              <Reversal sprint={u.sprint_number} department={(TEAMS.includes(u.department as Department) ? u.department : "Essence") as Department}>
                <p className="heading">{u.title ?? "An update"}</p>
                {updateWords(u.description) ? <p className="lede">{updateWords(u.description)}</p> : null}
              </Reversal>
              <div className="plane">
                <p className="label">Replaced on {pageOf(u.element_id)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty data-element="updates.list" title="No updates yet." />
      )}
    </main>
  );
}
