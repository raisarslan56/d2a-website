import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/admin';
import { mailConfigured } from '@/lib/mail';
import { company } from '@/lib/company';
import AdminShell from '@/components/admin/admin-shell';
import AccountForm from '@/components/admin/account-form';
import EmailTestButton from '@/components/admin/email-test-button';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Account', robots: { index: false, follow: false } };
export default async function AdminAccount() {
  const access = await requireAdmin('/admin/account');
  const mail = mailConfigured();
  return <AdminShell active="account" access={access}><div className="admin-page"><div className="container">
    <div className="dash-heading"><div><span className="eyebrow">D2A / ACCOUNT</span><h1>Account<span>.</span></h1><p>Your administrator details and connected services.</p></div></div>
    <div className="admin-account-grid">
      <section className="dash-card">
        <div className="dash-card-head"><div><h3>Administrator</h3><p>Sign in with either the email or the username.</p></div></div>
        <dl className="dash-facts">
          <div><dt>Email</dt><dd>{access.user?.email || 'Local development'}</dd></div>
          <div><dt>Username</dt><dd>{access.user?.username || '—'}</dd></div>
          <div><dt>Last sign-in</dt><dd>{access.user?.lastLoginAt ? new Date(access.user.lastLoginAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</dd></div>
        </dl>
        <h3 className="dash-subhead">Connected services</h3>
        <ul className="admin-services">
          <li><span className={'dash-mail-status ' + (mail ? 'sent' : 'not_configured')}>{mail ? 'Connected' : 'Not configured'}</span><div><strong>Business email · {company.email}</strong><small>Contact-form briefs are emailed to this inbox (Hostinger Mail).</small>{mail && <EmailTestButton />}</div></li>
          <li><span className="dash-mail-status sent">Active</span><div><strong>WeChat · {company.wechatDisplay}</strong><small>Shown by the green WeChat button on every public page.</small></div></li>
          <li><span className="dash-mail-status sent">Active</span><div><strong>File storage · Cloudflare R2</strong><small>Project uploads up to 25 MB each, any file type.</small></div></li>
        </ul>
      </section>
      {access.user ? <AccountForm /> : <section className="dash-card"><p className="dash-muted">Password changes are available when signed in with an administrator account.</p></section>}
    </div>
  </div></div></AdminShell>;
}
