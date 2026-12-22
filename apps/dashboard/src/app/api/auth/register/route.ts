import { NextResponse } from 'next/server';
import * as argon2 from 'argon2';
import { z } from 'zod';
import { pool } from '@/lib/db';
import { createSessionToken, COOKIE_NAME } from '@/lib/auth';

const Body = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' }, { status: 400 });
  const { name, email, password } = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING RETURNING id, email, name`,
    [email, name, await argon2.hash(password)]
  );
  const user = rows[0];
  if (!user) return NextResponse.json({ error: 'That email already has an account' }, { status: 409 });

  const res = NextResponse.json({ user }, { status: 201 });
  res.cookies.set(COOKIE_NAME, await createSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}
