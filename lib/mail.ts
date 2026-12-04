import { env } from 'cloudflare:workers';
import { company } from '@/lib/company';

// Hostinger Mail API: https://docs.hostinger.com/emails/mail-api
const MAIL_API = 'https://api.mail.hostinger.com/api/v1';
// Resource ID of the info@d2a.pro mailbox. Override with the MAIL_MAILBOX_ID variable if the mailbox changes.
const DEFAULT_MAILBOX_ID = 'AC410e96190bce1a0512c259aa4db8';

export type InquiryEmail = {
  id: string; name: string; email: string; company: string; services: string[];
  description: string; timeline: string; budget: string;
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function mailConfigured() {
  return Boolean((env as Cloudflare.Env).MAIL_API_TOKEN);
}

/** Sends a new-inquiry notification to the business inbox. Returns 'sent', 'not_configured' or 'failed'. */
export async function sendInquiryNotification(inquiry: InquiryEmail): Promise<'sent' | 'not_configured' | 'failed'> {
  const e = env as Cloudflare.Env;
  if (!e.MAIL_API_TOKEN) return 'not_configured';
  const to = e.MAIL_NOTIFY_TO || company.email;
  const rows: [string, string][] = [
    ['Reference', inquiry.id],
    ['Name', inquiry.name],
    ['Email', inquiry.email],
    ['Company', inquiry.company || '—'],
    ['Services', inquiry.services.join(', ')],
    ['Timeline', inquiry.timeline],
    ['Budget', inquiry.budget],
  ];
  const text = [
    'New project inquiry from d2a.pro', '',
    ...rows.map(([k, v]) => `${k}: ${v}`), '',
    'Project brief:', inquiry.description, '',
    `Reply directly to ${inquiry.email}. View all inquiries at https://d2a.pro/admin/inquiries`,
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;color:#14243b;max-width:620px">
<h2 style="color:#071526;margin:0 0 4px">New project inquiry</h2>
<p style="color:#65758a;margin:0 0 18px">Submitted through the d2a.pro contact form.</p>
<table style="border-collapse:collapse;width:100%;font-size:14px">${rows.map(([k, v]) => `<tr><td style="padding:8px 10px;border-bottom:1px solid #e0e7ef;color:#65758a;width:120px">${k}</td><td style="padding:8px 10px;border-bottom:1px solid #e0e7ef">${k === 'Email' ? `<a href="mailto:${escapeHtml(v)}">${escapeHtml(v)}</a>` : escapeHtml(v)}</td></tr>`).join('')}</table>
<h3 style="margin:22px 0 8px">Project brief</h3>
<p style="white-space:pre-wrap;line-height:1.6;background:#f3f7fb;border-radius:8px;padding:14px">${escapeHtml(inquiry.description)}</p>
<p style="margin-top:22px"><a href="mailto:${escapeHtml(inquiry.email)}?subject=${encodeURIComponent('Re: your D2A project inquiry ' + inquiry.id)}" style="background:#1268e9;color:#fff;padding:11px 18px;border-radius:6px;text-decoration:none">Reply to ${escapeHtml(inquiry.name)}</a>
&nbsp; <a href="https://d2a.pro/admin/inquiries" style="color:#1268e9">Open admin inbox</a></p>
</div>`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${MAIL_API}/mailboxes/${e.MAIL_MAILBOX_ID || DEFAULT_MAILBOX_ID}/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.MAIL_API_TOKEN}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        to: [to],
        displayName: 'D2A Website',
        subject: `New inquiry ${inquiry.id}: ${inquiry.name}${inquiry.company ? ' (' + inquiry.company + ')' : ''}`,
        text,
        html,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.error('Inquiry email failed', response.status, (await response.text()).slice(0, 300));
      return 'failed';
    }
    return 'sent';
  } catch (error) {
    console.error('Inquiry email failed', error);
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}
