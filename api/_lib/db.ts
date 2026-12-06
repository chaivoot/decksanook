import pg from 'pg';

let pool: pg.Pool | null = null;

export function dbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool() {
  if (!pool) {
    // One small pool per function instance; use Neon's pooled connection string.
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  }
  return pool;
}

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await getPool().query(text, params);
  return result.rows as T[];
}

export async function tx<T>(fn: (run: typeof q) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  const run = (async (text: string, params: unknown[] = []) => (await client.query(text, params)).rows) as typeof q;
  try {
    await client.query('begin');
    const out = await fn(run);
    await client.query('commit');
    return out;
  } catch (err) {
    await client.query('rollback');
    throw err;
  } finally {
    client.release();
  }
}
