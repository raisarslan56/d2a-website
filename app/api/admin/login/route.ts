import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { adminUsers } from '@/db/schema';
import { sameOrigin } from '@/lib/admin';
import { createSession, findAdmin, isRateLimited, recordFailedAttempt, sessionCookie, verifyPassword } from '@/lib/auth';

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or username.').max(254),
  password: z.string().min(1, 'Enter your password.').max(200),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Please sign in from this website.' }, { status: 403 });
  let input;
  try { input = loginSchema.safeParse(await request.json()); } catch { return Response.json({ error: 'Invalid sign-in request.' }, { status: 400 }); }
  if (!input.success) return Response.json({ error: input.error.issues[0]?.message || 'Check your details.' }, { status: 400 });
  const { identifier, password } = input.data;
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const keys = ['ip:' + ip, 'id:' + identifier.toLowerCase()];
  try {
    if (await isRateLimited(keys)) return Response.json({ error: 'Too many attempts. Please wait 15 minutes and try again.' }, { status: 429 });
    const user = await findAdmin(identifier);
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !valid) {
      await recordFailedAttempt(keys);
      return Response.json({ error: 'The email/username or password is incorrect.' }, { status: 401 });
    }
    const token = await createSession(user.id);
    await getDb().update(adminUsers).set({ lastLoginAt: new Date().toISOString() }).where(eq(adminUsers.id, user.id));
    const hostname = new URL(request.url).hostname;
    return Response.json({ ok: true, user: { email: user.email, username: user.username } }, { headers: { 'Set-Cookie': sessionCookie(token, hostname), 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Admin sign-in failed', error);
    return Response.json({ error: 'Sign-in is temporarily unavailable. Please try again shortly.' }, { status: 503 });
  }
}
