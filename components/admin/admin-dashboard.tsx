'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts';
import { ArrowUpRight, CheckCircle2, Clock3, Download, ExternalLink, FileText, FolderKanban, HardDrive, Inbox, LoaderCircle, Mail, PencilLine, Plus, RefreshCw, Search, Sparkles, X, FileCode2, FileImage, FileArchive } from 'lucide-react';
import Link from '@/components/site/link';
import type { DashboardProject, DashboardStats } from '@/lib/admin-stats';
import { assetUrl, fileSize } from '@/lib/upload-types';

const POLL_MS = 15000;
const PALETTE = ['#1268e9', '#6be1f2', '#0b2a47', '#7aa7e8', '#2fa58f', '#c49a4f', '#8e9fb3', '#4f6d8f', '#a5dfda', '#345c85'];
const KIND_LABEL: Record<string, string> = { html: 'Interactive dashboard', pdf: 'PDF report', image: 'Image', download: 'Download file' };

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function KindIcon({ kind, size = 18 }: { kind: string; size?: number }) {
  if (kind === 'html') return <FileCode2 size={size} />;
  if (kind === 'image') return <FileImage size={size} />;
  if (kind === 'download') return <FileArchive size={size} />;
  return <FileText size={size} />;
}

function ChartCard({ title, subtitle, children, empty }: { title: string; subtitle?: string; children: React.ReactNode; empty?: string | false }) {
  return <section className="dash-card dash-chart-card">
    <div className="dash-card-head"><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div></div>
    {empty ? <div className="dash-empty-chart">{empty}</div> : <div className="dash-chart-body">{children}</div>}
  </section>;
}

function Thumb({ project }: { project: DashboardProject }) {
  if (project.coverId) return <img src={assetUrl(project.coverId)} alt="" loading="lazy" />;
  if (project.primary) return <div className={'dash-thumb-file kind-' + project.primary.kind}><KindIcon kind={project.primary.kind} size={34} /><span>{KIND_LABEL[project.primary.kind] || 'File'}</span></div>;
  return <div className="dash-thumb-file kind-none"><Sparkles size={30} /><span>{project.fileCount ? `${project.fileCount} file${project.fileCount > 1 ? 's' : ''}` : 'No files yet'}</span></div>;
}

function ProjectDrawer({ project, onClose }: { project: DashboardProject; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const p = project.primary;
  return <div className="dash-drawer-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <aside className="dash-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div className="dash-drawer-head">
        <div>
          <span className={'status-pill ' + project.status}>{project.status}</span>{project.featured && <span className="status-pill featured">featured</span>}
          <h2 id="drawer-title">{project.title}</h2>
          <p>{project.category}{project.organization ? ' · ' + project.organization : ''}</p>
        </div>
        <button type="button" className="dash-icon-button" onClick={onClose} aria-label="Close project details" autoFocus><X size={18} /></button>
      </div>
      <div className="dash-drawer-preview">
        {!p ? <div className="dash-thumb-file kind-none"><Sparkles size={34} /><span>Choose a primary deliverable in the project editor to preview it here.</span></div>
          : p.kind === 'image' ? <img src={assetUrl(p.id)} alt={'Preview of ' + project.title} />
          : p.kind === 'html' ? <iframe src={assetUrl(p.id)} title={project.title + ' dashboard'} sandbox="allow-scripts" />
          : p.kind === 'pdf' ? <iframe src={assetUrl(p.id) + '#toolbar=0&navpanes=0'} title={project.title + ' report'} />
          : <div className="dash-thumb-file kind-download"><FileArchive size={34} /><span>{p.filename}</span></div>}
      </div>
      <div className="dash-drawer-actions">
        <Link className="button small" href={'/admin/projects?id=' + project.id}><PencilLine size={15} /> Edit project</Link>
        {project.status === 'published' && <Link className="button small outline" href={'/projects/' + project.slug} target="_blank">View live <ExternalLink size={14} /></Link>}
        {p && <Link className="text-link" href={assetUrl(p.id)} target="_blank">Open full size <ArrowUpRight size={15} /></Link>}
      </div>
      {project.summary && <p className="dash-drawer-summary">{project.summary}</p>}
      <dl className="dash-facts">
        <div><dt>Project URL</dt><dd>/projects/{project.slug}</dd></div>
        <div><dt>Last updated</dt><dd>{new Date(project.updatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</dd></div>
        <div><dt>Files</dt><dd>{project.fileCount} · {fileSize(project.bytes)}</dd></div>
        {project.tools && <div><dt>Tools</dt><dd>{project.tools}</dd></div>}
      </dl>
      <h3 className="dash-subhead">Files</h3>
      {project.files.length === 0 ? <p className="dash-muted">No files uploaded yet.</p> : <ul className="dash-file-list">
        {project.files.map(f => <li key={f.id}>
          <span className={'dash-file-icon kind-' + f.kind}><KindIcon kind={f.kind} /></span>
          <div><strong>{f.filename}</strong><small>.{f.extension} · {fileSize(f.size)}{f.id === p?.id ? ' · primary' : ''}{f.id === project.coverId ? ' · cover' : ''}</small></div>
          {f.kind !== 'download' && <a href={assetUrl(f.id)} target="_blank" rel="noopener noreferrer" aria-label={'Open ' + f.filename}><ExternalLink size={15} /></a>}
          <a href={assetUrl(f.id, true)} download={f.filename} aria-label={'Download ' + f.filename}><Download size={15} /></a>
        </li>)}
      </ul>}
    </aside>
  </div>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'published' | 'draft'>('all');

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const response = await fetch('/api/admin/stats', { cache: 'no-store' });
      if (response.status === 401) { window.location.assign('/admin/login?next=/admin'); return; }
      const data = await response.json() as DashboardStats & { error?: string };
      if (!response.ok) throw new Error(data.error || 'Dashboard data is unavailable.');
      setStats(data);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dashboard data is unavailable.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const poll = setInterval(() => { if (document.visibilityState === 'visible') load(); }, POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(poll); clearInterval(tick); document.removeEventListener('visibilitychange', onVisible); };
  }, [load]);

  const projects = useMemo(() => (stats?.projectList || []).filter(p =>
    (status === 'all' || p.status === status) &&
    `${p.title} ${p.category} ${p.tools} ${p.files.map(f => f.filename).join(' ')}`.toLowerCase().includes(query.toLowerCase())
  ), [stats, query, status]);
  const selectedProject = stats?.projectList.find(p => p.id === selected) || null;

  if (!stats) return <div className="admin-page"><div className="container">
    {error ? <div className="dash-card dash-error"><h2>Dashboard unavailable</h2><p>{error}</p><button className="button small" onClick={() => load(true)}>Try again</button></div>
      : <div className="dash-loading"><LoaderCircle className="spin" size={22} /> Loading your dashboard…</div>}
  </div></div>;

  const categoryData = stats.byCategory.map(c => ({ ...c, short: c.name.replace('Analytics & BI', 'Analytics').replace('Data engineering', 'Data eng.').replace('Machine learning', 'ML') }));
  const hasProjects = stats.projects.total > 0;

  return <div className="admin-page">
    <div className="container">
      <div className="dash-heading">
        <div>
          <span className="eyebrow">D2A / ADMIN DASHBOARD</span>
          <h1>Dashboard<span>.</span></h1>
          <p>Your portfolio, files and inquiries, updated live.</p>
        </div>
        <div className="dash-heading-actions">
          <span className={'dash-live' + (error ? ' offline' : '')}><span />{error ? 'Reconnecting…' : 'Live'} · updated {ago(stats.generatedAt, now)}</span>
          <button type="button" className="dash-icon-button" onClick={() => load(true)} aria-label="Refresh now" disabled={refreshing}><RefreshCw size={16} className={refreshing ? 'spin' : ''} /></button>
          <Link className="button small" href="/admin/projects#quick-upload"><Plus size={16} /> Upload project</Link>
        </div>
      </div>

      <div className="dash-kpis">
        <div className="dash-kpi"><span className="dash-kpi-icon"><FolderKanban size={20} /></span><div><small>Projects</small><strong>{stats.projects.total}</strong><p>{stats.projects.published} published · {stats.projects.draft} draft</p></div></div>
        <div className="dash-kpi"><span className="dash-kpi-icon"><HardDrive size={20} /></span><div><small>Files uploaded</small><strong>{stats.files.total}</strong><p>{fileSize(stats.files.bytes)} stored</p></div></div>
        <div className="dash-kpi"><span className="dash-kpi-icon"><Inbox size={20} /></span><div><small>Inquiries</small><strong>{stats.inquiries.total}</strong><p>{stats.inquiries.last30} in the last 30 days</p></div></div>
        <div className="dash-kpi"><span className={'dash-kpi-icon ' + (stats.email.notificationsConfigured ? 'ok' : 'warn')}><Mail size={20} /></span><div><small>Business email</small><strong className="dash-kpi-text">{stats.email.address}</strong><p>{stats.email.notificationsConfigured ? 'New inquiries are emailed here' : 'Email alerts not configured yet'}</p></div></div>
      </div>

      <div className="dash-grid">
        <ChartCard title="Projects by service" subtitle="Published and draft projects per capability" empty={!hasProjects && 'Projects you create will be charted here.'}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={categoryData} margin={{ top: 8, right: 8, left: -18, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6edf4" vertical={false} />
              <XAxis dataKey="short" tick={{ fontSize: 11, fill: '#65758a' }} tickLine={false} axisLine={false} interval={0} angle={-25} textAnchor="end" height={52} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65758a' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: '#f1f6fb' }} contentStyle={{ borderRadius: 8, border: '1px solid #dce6f0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="published" name="Published" stackId="a" fill="#1268e9" radius={[0, 0, 0, 0]} />
              <Bar dataKey="draft" name="Draft" stackId="a" fill="#a5dfda" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Files by type" subtitle="Every uploaded file, by extension" empty={stats.files.total === 0 && 'Upload files to a project to see the breakdown.'}>
          <div className="dash-donut">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={stats.files.byExtension} dataKey="value" nameKey="name" innerRadius={62} outerRadius={95} paddingAngle={2} stroke="none">
                  {stats.files.byExtension.map((entry, i) => <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v} file${Number(v) === 1 ? '' : 's'}`, '.' + String(n)]} contentStyle={{ borderRadius: 8, border: '1px solid #dce6f0', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <ul className="dash-legend">{stats.files.byExtension.map((e, i) => <li key={e.name}><span style={{ background: PALETTE[i % PALETTE.length] }} />.{e.name}<b>{e.value}</b></li>)}</ul>
          </div>
        </ChartCard>

        <ChartCard title="Inquiries over time" subtitle="New briefs per week, last 12 weeks">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={stats.inquiries.weekly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs><linearGradient id="inqFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1268e9" stopOpacity={0.35} /><stop offset="100%" stopColor="#1268e9" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6edf4" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#65758a' }} tickLine={false} axisLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#65758a' }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #dce6f0', fontSize: 12 }} labelFormatter={l => 'Week of ' + l} />
              <Area type="monotone" dataKey="count" name="Inquiries" stroke="#1268e9" strokeWidth={2} fill="url(#inqFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="What clients ask for" subtitle="Services selected in inquiries" empty={stats.inquiries.byService.length === 0 && 'No inquiries yet.'}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stats.inquiries.byService} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6edf4" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#65758a' }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 11, fill: '#4d657c' }} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: '#f1f6fb' }} contentStyle={{ borderRadius: 8, border: '1px solid #dce6f0', fontSize: 12 }} />
              <Bar dataKey="value" name="Inquiries" fill="#0b2a47" radius={[0, 4, 4, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <section className="dash-card dash-projects">
        <div className="dash-card-head dash-projects-head">
          <div><h3>Project gallery</h3><p>Select a project to preview its deliverable, files and details.</p></div>
          <div className="dash-project-tools">
            <label className="admin-search"><Search size={16} /><input aria-label="Search projects" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search projects or files…" /></label>
            <div className="admin-filters">{(['all', 'published', 'draft'] as const).map(s => <button type="button" key={s} className={status === s ? 'active' : ''} aria-pressed={status === s} onClick={() => setStatus(s)}>{s[0].toUpperCase() + s.slice(1)}</button>)}</div>
          </div>
        </div>
        {!hasProjects ? <div className="dash-empty">
          <Sparkles size={30} />
          <h4>Add your first project</h4>
          <p>Create a project, upload its files (PDF, HTML dashboards, images, spreadsheets, decks, archives or any other format), then publish it to the website.</p>
          <Link className="button small" href="/admin/projects#quick-upload"><Plus size={16} /> Create a project</Link>
        </div> : projects.length === 0 ? <p className="dash-muted">No projects match this view.</p> : <div className="dash-gallery">
          {projects.map(p => <button type="button" key={p.id} className="dash-project-card" onClick={() => setSelected(p.id)}>
            <div className="dash-thumb"><Thumb project={p} /><span className={'status-pill ' + p.status}>{p.status}</span></div>
            <div className="dash-project-body">
              <small>{p.category}</small>
              <h4>{p.title}</h4>
              <p>{p.summary || 'No summary yet.'}</p>
              <div className="dash-project-meta"><span><FileText size={13} /> {p.fileCount} file{p.fileCount === 1 ? '' : 's'}</span><span><Clock3 size={13} /> {ago(p.updatedAt, now)}</span>{p.featured && <span className="dash-featured"><CheckCircle2 size={13} /> Featured</span>}</div>
            </div>
          </button>)}
        </div>}
      </section>

      <section className="dash-card dash-inquiries">
        <div className="dash-card-head"><div><h3>Latest inquiries</h3><p>Newest briefs from the contact form.</p></div><Link className="text-link" href="/admin/inquiries">Open inbox <ArrowUpRight size={15} /></Link></div>
        {stats.inquiries.recent.length === 0 ? <p className="dash-muted">No inquiries yet.</p> : <ul className="dash-inquiry-list">
          {stats.inquiries.recent.map(i => <li key={i.id}>
            <div className="dash-avatar" aria-hidden="true">{i.name.trim()[0]?.toUpperCase() || '?'}</div>
            <div><strong>{i.name}{i.company ? <span> · {i.company}</span> : null}</strong><small>{i.services.join(' · ')}</small></div>
            <span className={'dash-mail-status ' + (i.emailStatus || 'none')}>{i.emailStatus === 'sent' ? 'Emailed' : i.emailStatus === 'failed' ? 'Email failed' : 'Saved'}</span>
            <time dateTime={i.createdAt}>{ago(i.createdAt, now)}</time>
            <a href={'mailto:' + i.email + '?subject=' + encodeURIComponent('Re: your D2A project inquiry ' + i.id)} className="dash-icon-button" aria-label={'Reply to ' + i.name}><Mail size={15} /></a>
          </li>)}
        </ul>}
      </section>
    </div>
    {selectedProject && <ProjectDrawer project={selectedProject} onClose={() => setSelected(null)} />}
  </div>;
}
