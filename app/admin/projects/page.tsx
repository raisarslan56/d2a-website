import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/admin';
import AdminShell from '@/components/admin/admin-shell';
import AdminPortfolio from '@/components/site/admin-portfolio';
import QuickUpload from '@/components/admin/quick-upload';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Projects', robots: { index: false, follow: false } };
export default async function AdminProjects() {
  const access = await requireAdmin('/admin/projects');
  return <AdminShell active="projects" access={access}><AdminPortfolio local={access.local} top={<QuickUpload />} /></AdminShell>;
}
