import { sameOrigin } from '@/lib/admin';
import { clearedSessionCookie, endSession, readCookie, SESSION_COOKIE } from '@/lib/auth';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  try { await endSession(readCookie(request.headers.get('cookie'), SESSION_COOKIE)); } catch { /* cookie is cleared regardless */ }
  return Response.json({ ok: true }, { headers: { 'Set-Cookie': clearedSessionCookie(new URL(request.url).hostname), 'Cache-Control': 'no-store' } });
}
