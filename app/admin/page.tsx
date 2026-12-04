import type { Metadata } from 'next';
import { requireAdmin } from '@/lib/admin';
import AdminShell from '@/components/admin/admin-shell';
import AdminDashboard from '@/components/admin/admin-dashboard';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin dashboard', robots: { index: false, follow: false } };
export default async function AdminHome() {
  const access = await requireAdmin('/admin');
  return <AdminShell active="dashboard" access={access}><AdminDashboard /></AdminShell>;
}
