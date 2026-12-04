import type { Metadata } from 'next';
import { desc } from 'drizzle-orm';
import { requireAdmin } from '@/lib/admin';
import { getDb } from '@/db';
import { inquiries } from '@/db/schema';
import AdminShell from '@/components/admin/admin-shell';
import AutoRefresh from '@/components/admin/auto-refresh';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Inquiries', robots: { index: false, follow: false } };
const statusLabel: Record<string, string> = { sent: 'Emailed to inbox', failed: 'Email failed · saved here', not_configured: 'Saved (email alerts off)', '': 'Saved' };
export default async function AdminInquiries() {
  const access = await requireAdmin('/admin/inquiries');
  let items: (typeof inquiries.$inferSelect)[] = []; let unavailable = false;
  try { items = await getDb().select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(200); } catch { unavailable = true; }
  const services = (value: string) => { try { return (JSON.parse(value) as string[]).join(' · '); } catch { return ''; } };
  return <AdminShell active="inquiries" access={access}><div className="admin-page"><div className="container">
    <div className="dash-heading"><div><span className="eyebrow">D2A / INBOX</span><h1>Inquiries<span>.</span></h1><p>Every brief from the contact form. New briefs are also emailed to info@d2a.pro.</p></div><div className="dash-heading-actions"><AutoRefresh seconds={30} /></div></div>
    {unavailable ? <div className="dash-card dash-error"><h2>The inbox is temporarily unavailable.</h2><p>Please reload in a moment.</p></div>
      : items.length === 0 ? <div className="dash-card dash-empty"><h4>No inquiries yet</h4><p>Briefs sent from the contact page will appear here.</p></div>
      : <div className="inquiry-list admin-inquiry-list">{items.map(item => <details className="inquiry-record" key={item.id}>
        <summary><div><span className="record-ref">{item.id}</span><h2>{item.name}<span>{item.company ? ' / ' + item.company : ''}</span></h2><p>{services(item.services)}</p></div>
          <div><time>{new Date(item.createdAt).toLocaleString('en-GB', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai' })}</time><span className={'dash-mail-status ' + (item.emailStatus || 'none')}>{statusLabel[item.emailStatus] ?? 'Saved'}</span><span className="record-expand">View brief +</span></div></summary>
        <div className="record-body"><div><span>CONTACT</span><p><a href={'mailto:' + item.email + '?subject=' + encodeURIComponent('Re: your D2A project inquiry ' + item.id)}>{item.email}</a></p></div><div><span>TIMELINE & BUDGET</span><p>{item.timeline} · {item.budget}</p></div><div className="record-description"><span>PROJECT BRIEF</span><p>{item.description}</p></div></div>
      </details>)}</div>}
  </div></div></AdminShell>;
}
