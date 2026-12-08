import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getAdminSession } from '@/lib/admin-auth';
import { getPool, isMysqlConfigured } from '@/lib/db';

interface SubmissionRow extends RowDataPacket {
  id: number;
  source_route: string | null;
  form_type: string;
  name: string;
  email: string | null;
  phone: string | null;
  subject: string | null;
  move_type: string | null;
  home_size: string | null;
  pickup_location: string | null;
  delivery_location: string | null;
  move_date: string | null;
  services_json: string | null;
  message: string | null;
  status: string;
  created_at: string;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isMysqlConfigured()) {
    return NextResponse.json({ ok: true, mysqlConfigured: false, submissions: [] });
  }

  try {
    const pool = getPool();
    const [rows] = await pool.query<SubmissionRow[]>(
      `SELECT id, source_route, form_type, name, email, phone, subject, move_type, home_size,
              pickup_location, delivery_location, move_date, services_json, message, status, created_at
       FROM form_submissions ORDER BY created_at DESC LIMIT 200`
    );
    return NextResponse.json({ ok: true, mysqlConfigured: true, submissions: rows });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isMysqlConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'MySQL is not configured.' },
      { status: 400 }
    );
  }

  const body = (await request.json()) as { id?: number; status?: string };
  const allowed = new Set(['new', 'contacted', 'quoted', 'archived']);
  if (!body.id || !body.status || !allowed.has(body.status)) {
    return NextResponse.json({ ok: false, error: 'Invalid submission update.' }, { status: 400 });
  }

  const pool = getPool();
  await pool.execute('UPDATE form_submissions SET status = ? WHERE id = ?', [
    body.status,
    body.id,
  ]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  if (!isMysqlConfigured()) {
    return NextResponse.json({ ok: false, error: 'MySQL is not configured.' }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get('id'));
  if (!id) {
    return NextResponse.json({ ok: false, error: 'Submission ID required.' }, { status: 400 });
  }

  const pool = getPool();
  await pool.execute('DELETE FROM form_submissions WHERE id = ?', [id]);
  return NextResponse.json({ ok: true });
}
