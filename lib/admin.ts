import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { readCookie, SESSION_COOKIE, userFromSession, type AdminUser } from '@/lib/auth';

export type AdminAccess = { allowed: boolean; local: boolean; user: AdminUser | null };

function hostnameOf(h: Headers) {
  const host = h.get('host') || h.get('x-forwarded-host') || '';
  try { return new URL('http://' + host).hostname; } catch { return ''; }
}

export async function adminAccess(request?: Request): Promise<AdminAccess> {
  const h = request?.headers ?? (await headers());
  let user: AdminUser | null = null;
  try {
    user = await userFromSession(readCookie(h.get('cookie'), SESSION_COOKIE));
  } catch {
    // Missing tables (migrations not yet applied) must not expose admin pages.
    user = null;
  }
  if (user) return { allowed: true, local: false, user };
  // Local development convenience only. This branch is removed from production builds.
  if (process.env.NODE_ENV === 'development' && ['localhost', '127.0.0.1', '[::1]', 'terminal.local'].includes(hostnameOf(h))) {
    return { allowed: true, local: true, user: null };
  }
  return { allowed: false, local: false, user: null };
}

/** For admin pages: sends signed-out visitors to the login page. */
export async function requireAdmin(path: string) {
  const access = await adminAccess();
  if (!access.allowed) redirect('/admin/login?next=' + encodeURIComponent(path));
  return access;
}

function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

/** For admin API routes: returns an error response, or null when allowed. */
export async function authorizeAdmin(request: Request) {
  if (!(await adminAccess(request)).allowed) return Response.json({ error: 'Your session has ended. Please sign in again.' }, { status: 401 });
  if (!sameOrigin(request)) return Response.json({ error: 'Invalid request origin.' }, { status: 403 });
  return null;
}

export { sameOrigin };
