import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminUsers } from '@/db/schema';
import { adminAccess, authorizeAdmin } from '@/lib/admin';
import { endOtherSessions, hashPassword, passwordProblem, readCookie, SESSION_COOKIE, verifyPassword } from '@/lib/auth';

const schema = z.object({ current: z.string().min(1).max(200), next: z.string().max(200) });

export async function POST(request: Request) {
  const denied = await authorizeAdmin(request); if (denied) return denied;
  const { user } = await adminAccess(request);
  if (!user) return Response.json({ error: 'Sign in with an administrator account to change its password.' }, { status: 400 });
  let input;
  try { input = schema.safeParse(await request.json()); } catch { return Response.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (!input.success) return Response.json({ error: 'Enter your current and new password.' }, { status: 400 });
  const problem = passwordProblem(input.data.next);
  if (problem) return Response.json({ error: problem }, { status: 400 });
  try {
    const db = getDb();
    const row = await db.select().from(adminUsers).where(eq(adminUsers.id, user.id)).get();
    if (!row || !(await verifyPassword(input.data.current, row.passwordHash))) return Response.json({ error: 'Your current password is incorrect.' }, { status: 400 });
    await db.update(adminUsers).set({ passwordHash: await hashPassword(input.data.next), updatedAt: new Date().toISOString() }).where(eq(adminUsers.id, user.id));
    await endOtherSessions(user.id, readCookie(request.headers.get('cookie'), SESSION_COOKIE));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Could not update the password. Please try again.' }, { status: 503 });
  }
}
