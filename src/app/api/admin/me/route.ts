import { NextResponse } from 'next/server';
import { getAdminCredentials, getAdminSession } from '@/lib/admin-auth';
import { isMysqlConfigured } from '@/lib/db';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, authenticated: false }, { status: 401 });
  }
  const { isDefaultPassword } = getAdminCredentials();
  return NextResponse.json({
    ok: true,
    authenticated: true,
    username: session.username,
    mysqlConfigured: isMysqlConfigured(),
    isDefaultPassword,
  });
}
