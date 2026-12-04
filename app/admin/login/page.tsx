import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { adminAccess } from '@/lib/admin';
import AdminLogin from '@/components/admin/admin-login';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin sign-in' };
export default async function AdminLoginPage() {
  const access = await adminAccess();
  if (access.user) redirect('/admin');
  return <AdminLogin />;
}
