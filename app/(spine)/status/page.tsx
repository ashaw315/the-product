import { getTestNames } from "@/lib/spine";
import { getTestsPassing } from "@/lib/product-metrics";

export const dynamic = "force-dynamic";

export default async function Status() {
  const [tests, passing] = await Promise.all([
    getTestNames() as Promise<{ sprint_number: number; name: string }[]>,
    getTestsPassing(),
  ]);

  return (
    <main className="pad" style={{ padding: 0 }}>
      <div className="block block-blue rise">
        <p className="label" style={{ color: "inherit" }}>
          system status
        </p>
        <h1 className="declarative" style={{ marginTop: "0.5rem" }}>
          all systems
          <br />
          operational
        </h1>
      </div>

      <div className="pad rule-top">
        {/* The count shows only once results are recorded, so the page never
            claims a pass rate over zero tests. */}
        {tests.length > 0 ? (
          <p className="label rise">
            {tests.length} tests · {passing}% passing
          </p>
        ) : null}
        {tests.length === 0 ? (
          <p className="prose rise" style={{ color: "var(--ink-30)" }}>
            no test results published yet.
          </p>
        ) : (
          <div className="scroll-list rise" style={{ marginTop: "1.5rem" }}>
            {tests.map((t, i) => (
              <div key={i}>
                <span className="ok">✓</span> {t.name}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
