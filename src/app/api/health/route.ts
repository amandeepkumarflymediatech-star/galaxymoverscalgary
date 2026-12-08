import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { getPool, isMysqlConfigured } from '@/lib/db';

interface CountRow extends RowDataPacket {
  total: number;
}

export async function GET() {
  if (!isMysqlConfigured()) {
    return NextResponse.json({
      ok: true,
      mysql: 'not_configured',
      fallback: 'local_json',
    });
  }

  try {
    const pool = getPool();
    const [rows] = await pool.query<CountRow[]>('SELECT COUNT(*) AS total FROM pages');
    return NextResponse.json({
      ok: true,
      mysql: 'connected',
      pagesCount: rows[0]?.total ?? 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mysql: 'error',
        error: (err as Error).message,
      },
      { status: 500 }
    );
  }
}
