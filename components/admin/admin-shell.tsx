import Link from '@/components/site/link';
import { LayoutDashboard, FolderKanban, Inbox, UserRound, ExternalLink } from 'lucide-react';
import type { AdminAccess } from '@/lib/admin';
import LogoutButton from './logout-button';
import './admin.css';

const tabs = [
  ['dashboard', '/admin', 'Dashboard', LayoutDashboard],
  ['projects', '/admin/projects', 'Projects', FolderKanban],
  ['inquiries', '/admin/inquiries', 'Inquiries', Inbox],
  ['account', '/admin/account', 'Account', UserRound],
] as const;

export default function AdminShell({ active, access, children }: { active: (typeof tabs)[number][0]; access: AdminAccess; children: React.ReactNode }) {
  return <div className="admin-shell">
    <div className="admin-shell-bar">
      <div className="container admin-shell-inner">
        <nav className="admin-tabs" aria-label="Admin sections">
          {tabs.map(([id, href, label, Icon]) => <Link key={id} href={href} className={active === id ? 'active' : ''} aria-current={active === id ? 'page' : undefined}><Icon size={16} aria-hidden="true" />{label}</Link>)}
        </nav>
        <div className="admin-shell-user">
          <Link href="/" target="_blank" className="admin-view-site">View site <ExternalLink size={14} /></Link>
          <span className="admin-user-chip" title={access.user?.email}>{access.user ? access.user.username : 'Local dev'}</span>
          {access.user && <LogoutButton />}
        </div>
      </div>
    </div>
    {children}
  </div>;
}
