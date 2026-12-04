import { authorizeAdmin } from '@/lib/admin';
import { mailConfigured, sendInquiryNotification } from '@/lib/mail';

/** Sends a sample notification to the business inbox so the admin can confirm email delivery. */
export async function POST(request: Request) {
  const denied = await authorizeAdmin(request); if (denied) return denied;
  if (!mailConfigured()) return Response.json({ error: 'Email alerts are not configured yet. Add the MAIL_API_TOKEN secret and redeploy.' }, { status: 400 });
  const result = await sendInquiryNotification({
    id: 'TEST-' + crypto.randomUUID().slice(0, 6).toUpperCase(),
    name: 'D2A website test',
    email: 'info@d2a.pro',
    company: '',
    services: ['Help me decide'],
    description: 'This is a test message sent from the D2A admin panel to confirm that contact-form notifications reach info@d2a.pro.',
    timeline: 'Flexible',
    budget: 'Let’s discuss',
  });
  if (result !== 'sent') return Response.json({ error: 'The email could not be sent. Check that the Mail API token is valid.' }, { status: 502 });
  return Response.json({ ok: true });
}
