'use client';
import { useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, FileText, LoaderCircle, PencilLine, Send, UploadCloud, X, Save } from 'lucide-react';
import Link from '@/components/site/link';
import { categories, type PortfolioAsset, type PortfolioProject, type ProjectInput } from '@/lib/portfolio-schema';
import { fileSize, MAX_FILES_PER_PROJECT, MAX_UPLOAD_BYTES } from '@/lib/upload-types';

type FileState = { file: File; status: 'waiting' | 'uploading' | 'done' | 'error'; error?: string };
type Result = { id: string; slug: string; title: string; status: 'published' | 'draft'; failed: number };

const slugify = (v: string) => v.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
const randomSuffix = () => Math.random().toString(36).slice(2, 6);
// The file visitors see first: an interactive dashboard beats a PDF, which beats an image, which beats anything else.
const rank = (kind: PortfolioAsset['kind']) => ({ html: 0, pdf: 1, image: 2, download: 3 })[kind];

export const PROJECTS_CHANGED = 'd2a:projects-changed';

export default function QuickUpload() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProjectInput['category']>('Data science');
  const [tools, setTools] = useState('');
  const [problem, setProblem] = useState('');
  const [results, setResults] = useState('');
  const [featured, setFeatured] = useState(false);
  const [files, setFiles] = useState<FileState[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setError('');
    const next = [...files];
    for (const file of Array.from(list)) {
      if (next.length >= MAX_FILES_PER_PROJECT) { setError(`Up to ${MAX_FILES_PER_PROJECT} files per project.`); break; }
      if (file.size > MAX_UPLOAD_BYTES) { setError(`${file.name} is larger than 25 MB.`); continue; }
      if (!next.some(f => f.file.name === file.name && f.file.size === file.size)) next.push({ file, status: 'waiting' });
    }
    setFiles(next);
    if (input.current) input.current.value = '';
  }

  function reset() {
    setTitle(''); setTools(''); setProblem(''); setResults(''); setFeatured(false); setFiles([]); setError(''); setResult(null); setCategory('Data science');
  }

  async function submit(status: 'published' | 'draft') {
    setError('');
    if (title.trim().length < 3) { setError('Give the project a name (at least 3 characters).'); return; }
    if (!files.length) { setError('Add at least one file: an HTML dashboard, PDF, image or any other format.'); return; }
    setBusy(true);
    const base: ProjectInput = {
      slug: slugify(title) || 'project-' + randomSuffix(), title: title.trim().slice(0, 120), category,
      summary: (problem.trim() || results.trim()).replace(/\s+/g, ' ').slice(0, 300),
      description: problem.trim().slice(0, 6000), organization: '', tools: tools.trim().slice(0, 500),
      outcome: results.trim().slice(0, 2000), note: '', steps: [], chartType: 'bars', chartTitle: '', chartData: [],
      isSample: false, featured, status: 'draft', primaryAssetId: null, coverAssetId: null,
    };
    if (base.slug.length < 3) base.slug = base.slug + '-' + randomSuffix();
    try {
      // 1. Create the project as a hidden draft (retry once with a unique URL if the name is taken).
      let project: PortfolioProject | undefined;
      for (let attempt = 0; attempt < 2 && !project; attempt++) {
        const body = attempt ? { ...base, slug: base.slug.slice(0, 74) + '-' + randomSuffix() } : base;
        const r = await fetch('/api/admin/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json() as { project?: PortfolioProject; error?: string };
        if (r.status === 401) { window.location.assign('/admin/login?next=/admin/projects'); return; }
        if (r.ok && j.project) project = j.project;
        else if (r.status !== 409) throw new Error(j.error || 'Could not create the project.');
      }
      if (!project) throw new Error('Could not create the project. Try a different name.');

      // 2. Upload every file.
      const uploaded: PortfolioAsset[] = [];
      for (let i = 0; i < files.length; i++) {
        setFiles(old => old.map((f, n) => n === i ? { ...f, status: 'uploading', error: undefined } : f));
        try {
          const form = new FormData(); form.append('file', files[i].file);
          const r = await fetch(`/api/admin/projects/${project.id}/assets`, { method: 'POST', body: form });
          const j = await r.json() as { asset?: PortfolioAsset; error?: string };
          if (!r.ok || !j.asset) throw new Error(j.error || 'Upload failed.');
          uploaded.push(j.asset);
          setFiles(old => old.map((f, n) => n === i ? { ...f, status: 'done' } : f));
        } catch (err) {
          setFiles(old => old.map((f, n) => n === i ? { ...f, status: 'error', error: err instanceof Error ? err.message : 'Upload failed.' } : f));
        }
      }
      if (!uploaded.length) throw new Error('None of the files could be uploaded. The project was kept as a hidden draft; fix the files and try again from the project list.');

      // 3. Choose the main file and cover, then publish (or keep as draft).
      const primary = [...uploaded].sort((a, b) => rank(a.kind) - rank(b.kind))[0];
      const cover = primary.kind === 'image' ? primary : uploaded.find(a => a.kind === 'image');
      const final = { ...base, slug: project.slug, status, primaryAssetId: primary.id, coverAssetId: cover?.id ?? null };
      const r = await fetch(`/api/admin/projects/${project.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(final) });
      const j = await r.json() as { project?: PortfolioProject; error?: string };
      if (!r.ok) throw new Error(j.error || 'Files were uploaded, but the project could not be published. Open it in the project list to finish.');
      setResult({ id: project.id, slug: project.slug, title: final.title, status, failed: files.length - uploaded.length });
      window.dispatchEvent(new Event(PROJECTS_CHANGED));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      window.dispatchEvent(new Event(PROJECTS_CHANGED));
    } finally {
      setBusy(false);
    }
  }

  if (result) return <section className="quick-upload dash-card" id="quick-upload">
    <div className="quick-done">
      <CheckCircle2 size={38} />
      <h2>{result.status === 'published' ? 'Project published.' : 'Draft saved.'}</h2>
      <p><strong>{result.title}</strong> {result.status === 'published' ? 'is now live on your website.' : 'is saved privately. Publish it from the project list when ready.'}
        {result.failed > 0 && <span className="form-error"> {result.failed} file{result.failed > 1 ? 's' : ''} could not be uploaded.</span>}</p>
      <div className="quick-actions">
        {result.status === 'published' && <Link className="button" href={'/projects/' + result.slug} target="_blank">View on website <ExternalLink size={15} /></Link>}
        <Link className="button outline" href={'/admin/projects?id=' + result.id}><PencilLine size={15} /> Edit details</Link>
        <button type="button" className="text-link quick-again" onClick={reset}>Upload another project</button>
      </div>
    </div>
  </section>;

  return <section className="quick-upload dash-card" id="quick-upload">
    <div className="dash-card-head"><div><h3><UploadCloud size={19} /> Quick upload</h3><p>Name, tech stack, problem, results and your files. That’s all it takes to publish.</p></div></div>
    <div className="quick-grid">
      <div className="quick-fields">
        <label>Project name *<input value={title} maxLength={120} onChange={e => setTitle(e.target.value)} placeholder="Heart Disease Classification Project" disabled={busy} /></label>
        <div className="quick-pair">
          <label>Tech stack<input value={tools} maxLength={500} onChange={e => setTools(e.target.value)} placeholder="Python, Pandas, Scikit-learn, Plotly" disabled={busy} /></label>
          <label>Service<select value={category} onChange={e => setCategory(e.target.value as ProjectInput['category'])} disabled={busy}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label>The problem<textarea rows={3} maxLength={6000} value={problem} onChange={e => setProblem(e.target.value)} placeholder="What needed solving, and for whom?" disabled={busy} /></label>
        <label>Results<textarea rows={3} maxLength={2000} value={results} onChange={e => setResults(e.target.value)} placeholder="What the project delivered, e.g. 88% accuracy, a live dashboard…" disabled={busy} /></label>
        <label className="quick-check"><input type="checkbox" checked={featured} onChange={e => setFeatured(e.target.checked)} disabled={busy} /> Feature on the homepage</label>
      </div>
      <div className="quick-files">
        <div className={'quick-drop' + (dragging ? ' dragging' : '')}
          onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); if (!busy) addFiles(e.dataTransfer.files); }}
          onClick={() => !busy && input.current?.click()} role="button" tabIndex={0}
          onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !busy) { e.preventDefault(); input.current?.click(); } }}>
          <UploadCloud size={34} />
          <strong>Drop files here or click to choose</strong>
          <span>HTML dashboards, PDFs and images show as previews. Excel, Word, PowerPoint, CSV, ZIP, notebooks and other files become downloads. Up to 25 MB each.</span>
          <input ref={input} type="file" multiple hidden onChange={e => addFiles(e.target.files)} />
        </div>
        {files.length > 0 && <ul className="quick-file-list">{files.map((f, i) => <li key={f.file.name + i} className={f.status}>
          <FileText size={16} />
          <div><strong>{f.file.name}</strong><small>{fileSize(f.file.size)}{f.status === 'uploading' ? ' · uploading…' : f.status === 'done' ? ' · uploaded' : f.status === 'error' ? ' · ' + f.error : ''}</small></div>
          {f.status === 'uploading' ? <LoaderCircle size={16} className="spin" /> : f.status === 'done' ? <CheckCircle2 size={16} /> :
            !busy && <button type="button" aria-label={'Remove ' + f.file.name} onClick={() => setFiles(old => old.filter((_, n) => n !== i))}><X size={15} /></button>}
        </li>)}</ul>}
      </div>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="quick-actions">
      <button type="button" className="button" onClick={() => submit('published')} disabled={busy}>{busy ? <LoaderCircle size={16} className="spin" /> : <Send size={16} />} {busy ? 'Uploading…' : 'Publish project'}</button>
      <button type="button" className="button outline" onClick={() => submit('draft')} disabled={busy}><Save size={16} /> Save as draft</button>
      <span className="quick-note">The best file is chosen automatically as the preview: HTML dashboard, then PDF, then image.</span>
    </div>
  </section>;
}
