import { authorizeAdmin } from '@/lib/admin';
import { dashboardStats } from '@/lib/admin-stats';

export async function GET(request: Request) {
  const denied = await authorizeAdmin(request); if (denied) return denied;
  try {
    return Response.json(await dashboardStats(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Dashboard statistics failed', error);
    return Response.json({ error: 'Dashboard data is temporarily unavailable.' }, { status: 503 });
  }
}
