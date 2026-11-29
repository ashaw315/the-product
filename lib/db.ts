import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

// Lazy: don't throw at import time, so pure helpers (getUser)
// and the test suite can load without a database.
//
// The site talks to Neon over HTTP. A database on this machine (the loop's
// rehearsals in CI) is reached with node-postgres instead, through the same
// tagged template.
let _sql: NeonQueryFunction<false, false> | null = null;

type Pool = { query: (text: string, values: unknown[]) => Promise<{ rows: unknown[] }> };

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url);

function localSql(url: string) {
  let pool: Promise<Pool> | null = null;
  return (strings: TemplateStringsArray, ...values: unknown[]) => {
    if (!pool) pool = import("pg").then(({ default: pg }) => new pg.Pool({ connectionString: url, max: 4 }) as Pool);
    const text = strings.reduce((acc, part, i) => acc + part + (i < values.length ? `$${i + 1}` : ""), "");
    return pool.then((p) => p.query(text, values)).then((r) => r.rows);
  };
}

export const sql = ((...args: unknown[]) => {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) {
      throw new Error("DATABASE_URL is not set");
    }
    _sql = (isLocal(url) ? localSql(url) : neon(url)) as unknown as NeonQueryFunction<false, false>;
  }
  // forward tagged-template invocation
  // @ts-expect-error tagged template args forwarded verbatim
  return _sql(...args);
}) as unknown as NeonQueryFunction<false, false>;
