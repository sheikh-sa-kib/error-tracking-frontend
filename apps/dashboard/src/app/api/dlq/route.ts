import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { MY_PROJECT_IDS } from '@/lib/mine';

// Failed jobs carry their project id in the payload; show and change only the caller's own
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { rows } = await pool.query(
    `SELECT id, queue, job_id, job_name, error_message, attempts, first_failed_at, last_failed_at, replayed_at
       FROM dead_letter
      WHERE payload->>'projectId' IN (${MY_PROJECT_IDS})
      ORDER BY created_at DESC
      LIMIT 50`,
    [user.id]
  );
  return NextResponse.json({ deadLetters: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: 'Missing dead letter id' }, { status: 400 });
  }
  const { rows } = await pool.query(
    `UPDATE dead_letter SET replayed_at = now()
      WHERE id = $2 AND payload->>'projectId' IN (${MY_PROJECT_IDS})
      RETURNING id, job_name, replayed_at`,
    [user.id, id]
  );
  if (!rows[0]) return NextResponse.json({ error: 'Dead letter not found' }, { status: 404 });
  return NextResponse.json({ success: true, replayed: rows[0] });
}
