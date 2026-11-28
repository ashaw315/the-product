// Database access for the planning job. Uses a standard Postgres connection,
// so the job runs the same against Neon, a Neon branch or a local Postgres.

import pg from "pg";

const isLocal = (url) => /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url) || /[?&]host=\//.test(url);

export function connect(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set.");
  const pool = new pg.Pool({
    connectionString: url,
    ssl: isLocal(url) ? false : { rejectUnauthorized: true },
    max: 2,
  });
  const rows = (client) => (text, params = []) => client.query(text, params).then((r) => r.rows);

  return {
    query: rows(pool),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await work({ query: rows(client) });
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    },
    end: () => pool.end(),
  };
}
