// ─── Database Client for Dashboard ───
// Next.js server-side connection pool.

import pg from 'pg';

const DATABASE_URL =
  process.env['DATABASE_URL'] ?? 'postgres://fp:fp@localhost:5435/fingerprint';

// Global singleton to prevent pool exhaustion during hot reload
const globalForDb = globalThis as unknown as {
  pgPool?: pg.Pool;
};

export const pool =
  globalForDb.pgPool ??
  new pg.Pool({
    connectionString: DATABASE_URL,
    max: 15,
  });

// An idle connection the database drops (Neon suspends) must not crash the process
if (!globalForDb.pgPool) pool.on('error', (err) => console.error('idle database connection lost', err.message));

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pgPool = pool;
}
