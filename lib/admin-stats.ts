import { env } from 'cloudflare:workers';
import { desc } from 'drizzle-orm';
import { getDb } from '@/db';
import { inquiries, portfolioAssets, portfolioProjects } from '@/db/schema';
import { categories } from '@/lib/portfolio-schema';
import { company } from '@/lib/company';

export type Named = { name: string; value: number };
export type DashboardProject = {
  id: string; title: string; slug: string; category: string; status: string; featured: boolean;
  summary: string; tools: string; organization: string; updatedAt: string; createdAt: string;
  fileCount: number; bytes: number;
  primary: { id: string; kind: string; filename: string } | null;
  coverId: string | null;
  files: { id: string; filename: string; kind: string; size: number; extension: string }[];
};
export type DashboardStats = {
  generatedAt: string;
  projects: { total: number; published: number; draft: number; featured: number };
  files: { total: number; bytes: number; byKind: Named[]; byExtension: Named[] };
  byCategory: { name: string; published: number; draft: number }[];
  inquiries: {
    total: number; last30: number;
    weekly: { week: string; count: number }[];
    byService: Named[];
    recent: { id: string; name: string; company: string; email: string; services: string[]; createdAt: string; emailStatus: string }[];
  };
  projectList: DashboardProject[];
  email: { address: string; notificationsConfigured: boolean };
};

const extensionOf = (filename: string) => (filename.includes('.') ? filename.split('.').pop()!.toLowerCase() : 'file');
const count = (values: string[]): Named[] => {
  const map = new Map<string, number>();
  for (const v of values) map.set(v, (map.get(v) || 0) + 1);
  return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};
const parseList = (value: string) => { try { const v = JSON.parse(value); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };

export async function dashboardStats(): Promise<DashboardStats> {
  const db = getDb();
  const [projects, assets, inquiryRows] = await Promise.all([
    db.select().from(portfolioProjects),
    db.select().from(portfolioAssets),
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)),
  ]);

  const projectList: DashboardProject[] = projects
    .map(p => {
      const files = assets.filter(a => a.projectId === p.id);
      const primary = files.find(a => a.id === p.primaryAssetId);
      return {
        id: p.id, title: p.title, slug: p.slug, category: p.category, status: p.status, featured: p.featured,
        summary: p.summary, tools: p.tools, organization: p.organization, updatedAt: p.updatedAt, createdAt: p.createdAt,
        fileCount: files.length, bytes: files.reduce((s, a) => s + a.size, 0),
        primary: primary ? { id: primary.id, kind: primary.kind, filename: primary.filename } : null,
        coverId: files.some(a => a.id === p.coverAssetId && a.kind === 'image') ? p.coverAssetId : primary?.kind === 'image' ? primary.id : null,
        files: files.map(a => ({ id: a.id, filename: a.filename, kind: a.kind, size: a.size, extension: extensionOf(a.filename) })),
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  // Last 12 weeks, oldest first, weeks starting Monday (UTC).
  const now = new Date();
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)));
  const weekly = Array.from({ length: 12 }, (_, i) => {
    const start = new Date(monday.getTime() - (11 - i) * 7 * 86400000);
    const end = new Date(start.getTime() + 7 * 86400000);
    const countInWeek = inquiryRows.filter(r => r.createdAt >= start.toISOString() && r.createdAt < end.toISOString()).length;
    return { week: start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), count: countInWeek };
  });
  const since30 = new Date(now.getTime() - 30 * 86400000).toISOString();

  return {
    generatedAt: now.toISOString(),
    projects: {
      total: projects.length,
      published: projects.filter(p => p.status === 'published').length,
      draft: projects.filter(p => p.status !== 'published').length,
      featured: projects.filter(p => p.featured).length,
    },
    files: {
      total: assets.length,
      bytes: assets.reduce((s, a) => s + a.size, 0),
      byKind: count(assets.map(a => a.kind)),
      byExtension: count(assets.map(a => extensionOf(a.filename))).slice(0, 10),
    },
    byCategory: categories.map(name => ({
      name,
      published: projects.filter(p => p.category === name && p.status === 'published').length,
      draft: projects.filter(p => p.category === name && p.status !== 'published').length,
    })),
    inquiries: {
      total: inquiryRows.length,
      last30: inquiryRows.filter(r => r.createdAt >= since30).length,
      weekly,
      byService: count(inquiryRows.flatMap(r => parseList(r.services))),
      recent: inquiryRows.slice(0, 6).map(r => ({ id: r.id, name: r.name, company: r.company, email: r.email, services: parseList(r.services), createdAt: r.createdAt, emailStatus: r.emailStatus })),
    },
    projectList,
    email: { address: company.email, notificationsConfigured: Boolean((env as Cloudflare.Env).MAIL_API_TOKEN) },
  };
}
