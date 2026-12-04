'use client';
import { useEffect, useRef, useState } from 'react';
import { Plus, Search, ArrowUpRight, Save, Send, Eye, LayoutDashboard, FileText, CheckCircle2, LoaderCircle } from 'lucide-react';
import Link from '@/components/site/link';
import { projectSchema, categories, type PortfolioProject, type ProjectInput, type PortfolioAsset } from '@/lib/portfolio-schema';
import ProjectDeliverable from './project-deliverable';
import ProjectAssetsEditor from './project-assets-editor';
const blank:ProjectInput={slug:'',title:'',category:'Data science',summary:'',description:'',organization:'',tools:'',outcome:'',note:'',steps:[],chartType:'bars',chartTitle:'Project overview',chartData:[],isSample:false,primaryAssetId:null,coverAssetId:null,featured:false,status:'draft'};
export default function AdminPortfolio({local,top}:{local:boolean;top?:React.ReactNode}){
 const [items,setItems]=useState<PortfolioProject[]>([]),[draft,setDraft]=useState<ProjectInput>(blank),[currentId,setCurrentId]=useState<string|null>(null),[selectedStatus,setSelectedStatus]=useState('All'),[query,setQuery]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[preview,setPreview]=useState(false),[dirty,setDirty]=useState(false),[confirmSwitch,setConfirmSwitch]=useState<null|(()=>void)>(null);
 const [assets,setAssets]=useState<PortfolioAsset[]>([]),[uploadBusy,setUploadBusy]=useState(false),[stepText,setStepText]=useState('');const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
  let cancelled=false;

  fetch('/api/admin/projects',{cache:'no-store'})
   .then(async r=>{
    const j=await r.json() as {projects?:PortfolioProject[];error?:string};
    if(!r.ok) throw new Error(j.error);
    return j;
   })
   .then(j=>{
    if(cancelled) return;
    const list=j.projects||[];
    setItems(list);
    // Deep links from the dashboard: /admin/projects?id=<project> or ?new=1
    const params=new URLSearchParams(window.location.search);
    const target=list.find(p=>p.id===params.get('id'));
    if(target){setDraft({...target});setCurrentId(target.id);setAssets(target.assets||[]);setStepText((target.steps||[]).join('\n'));}
    if(target||params.get('new'))requestAnimationFrame(()=>heading.current?.focus());
   })
   .catch(e=>{
    if(!cancelled) setError(e instanceof Error?e.message:'Could not load projects.');
   })
   .finally(()=>{
    if(!cancelled) setLoading(false);
   });

  return ()=>{cancelled=true};
 },[]);
 // Refresh the library when the quick upload form creates a project.
 useEffect(()=>{const refresh=()=>{fetch('/api/admin/projects',{cache:'no-store'}).then(r=>r.ok?r.json() as Promise<{projects?:PortfolioProject[]}>:null).then(j=>{if(j?.projects)setItems(j.projects)}).catch(()=>{})};window.addEventListener('d2a:projects-changed',refresh);return()=>window.removeEventListener('d2a:projects-changed',refresh)},[]);
 useEffect(()=>{if(!dirty)return;const f=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',f);return()=>window.removeEventListener('beforeunload',f)},[dirty]);
 const slugify=(v:string)=>v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 function changeTitle(value:string){setDraft(d=>({...d,title:value,slug:!currentId&&(!d.slug||d.slug===slugify(d.title))?slugify(value):d.slug}));setDirty(true);setError('');setNotice('')}
 function change<K extends keyof ProjectInput>(key:K,value:ProjectInput[K]){setDraft(d=>({...d,[key]:value}));setDirty(true);setError('');setNotice('')}
 function switchTo(p?:PortfolioProject){if(uploadBusy)return;const action=()=>{setDraft(p?{...p}:structuredClone(blank));setCurrentId(p?.id||null);setAssets(p?.assets||[]);setStepText((p?.steps||[]).join('\n'));setDirty(false);setError('');setNotice('');setPreview(false);setConfirmSwitch(null);requestAnimationFrame(()=>heading.current?.focus())};if(dirty)setConfirmSwitch(()=>action);else action()}
 function parseDraft(status:'draft'|'published'){
  const input={...draft,status,steps:stepText.split('\n').map(s=>s.trim()).filter(Boolean)};const parsed=projectSchema.safeParse(input);if(!parsed.success)throw new Error(parsed.error.issues[0].message);return parsed.data;
 }
 async function save(status:'draft'|'published'){
  setError('');setNotice('');let input;try{input=parseDraft(status)}catch(e){setError(e instanceof Error?e.message:'Check the project fields.');return}
  setBusy(true);try{const r=await fetch(currentId?`/api/admin/projects/${currentId}`:'/api/admin/projects',{method:currentId?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const j=await r.json() as {project?:PortfolioProject;error?:string};if(!r.ok||!j.project)throw new Error(j.error||'Project could not be saved.');const p=j.project;setItems(old=>[p,...old.filter(x=>x.id!==p.id)]);setDraft(p);setAssets(p.assets||[]);setCurrentId(p.id);setDirty(false);setNotice(status==='published'?'Project published. It is now visible on the main website.':'Draft saved. This project is hidden from the main website.');}
  catch(e){setError(e instanceof Error?e.message:'Could not save. Your entries are still here.')}finally{setBusy(false)}
 }
 const visible=items.filter(p=>(selectedStatus==='All'||p.status===selectedStatus.toLowerCase())&&`${p.title} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
 const previewProject={...draft,id:currentId||'preview',createdAt:'',updatedAt:'',assets,steps:stepText.split('\n').filter(Boolean)} as PortfolioProject;
 return <div className="admin-workspace"><div className="container"><div className="admin-heading"><div><span className="eyebrow">D2A / PROJECTS</span><h1>Projects<span>.</span></h1><p>Create projects, upload any file, and publish to the website instantly.</p></div><div className="admin-toplinks"><span className="admin-access">{local?'Local developer workspace':'Signed in as administrator'}</span><Link href="/projects" target="_blank">View portfolio <ArrowUpRight size={16}/></Link><Link href="/admin">Dashboard <ArrowUpRight size={16}/></Link></div></div>
 <div className="admin-stats">{[[LayoutDashboard,'Total projects',items.length],[CheckCircle2,'Published',items.filter(p=>p.status==='published').length],[FileText,'Drafts',items.filter(p=>p.status==='draft').length]].map(([Icon,label,count],i)=>{const I=Icon as typeof LayoutDashboard;return <div key={i}><I size={22}/><span>{label as string}</span><strong>{count as number}</strong></div>})}</div>
 {top}
 <div className="admin-editor-title"><h2>Project library & detailed editor</h2><p>Open any project to edit every field, add or remove files, or switch it between draft and published.</p></div>
 <div className="admin-layout"><aside className="admin-library"><div className="admin-library-head"><h2>Project library</h2><button type="button" className="button small" onClick={()=>switchTo()}><Plus size={16}/> New</button></div><label className="admin-search"><Search size={16}/><input aria-label="Search admin projects" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a project…"/></label><div className="admin-filters">{['All','Published','Draft'].map(s=><button type="button" key={s} className={selectedStatus===s?'active':''} aria-pressed={selectedStatus===s} onClick={()=>setSelectedStatus(s)}>{s}</button>)}</div>{loading?<p className="admin-loading">Loading project library…</p>:visible.map(p=><button type="button" key={p.id} className={`admin-project ${currentId===p.id?'selected':''}`} onClick={()=>switchTo(p)}><span className={'status-pill '+p.status}>{p.status}</span><h3>{p.title}</h3><p>{p.category}</p><small>/projects/{p.slug}</small></button>)}{!loading&&!visible.length&&<p className="admin-loading">No projects in this view.</p>}</aside>
 <section className="admin-editor"><div className="editor-heading"><div><small>{currentId?'EDIT PROJECT':'CREATE PROJECT'}{dirty?' · UNSAVED CHANGES':''}</small><h2 ref={heading} tabIndex={-1}>{currentId?draft.title||'Untitled project':'Make your work visible.'}</h2></div><button type="button" className="editor-preview" disabled={uploadBusy} aria-pressed={preview} onClick={()=>setPreview(!preview)}><Eye size={16}/>{preview?'Edit fields':'Preview'}</button></div>
 {notice&&<div className="admin-notice" role="status"><CheckCircle2 size={18}/><span>{notice}</span>{draft.status==='published'&&<Link href={`/projects/${draft.slug}`} target="_blank">Open project ↗</Link>}</div>}
 {error&&<p className="form-error" role="alert">{error}</p>}
 {preview?<div className="admin-preview"><h3>{draft.title||'Your project title'}</h3><p>{draft.summary||'Your project summary appears here.'}</p><ProjectDeliverable key={currentId||'preview'} project={previewProject}/><p className="preview-note">Preview only. Use Publish project to show this content on the website.</p></div>:<form className="project-editor-form" onSubmit={e=>{e.preventDefault();const button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement;save(button?.value==='published'?'published':'draft')}}>
 <div className="editor-section"><h3><span>01</span> Project essentials</h3><div className="field-pair"><label>Project title *<input required minLength={3} maxLength={120} value={draft.title} onChange={e=>changeTitle(e.target.value)} placeholder="Customer intelligence dashboard"/></label><label>Project URL *<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={3} maxLength={80} value={draft.slug} onChange={e=>change('slug',e.target.value)} placeholder="customer-intelligence"/><small>/projects/{draft.slug||'your-project'}</small></label></div><div className="field-pair"><label>Capability<select value={draft.category} onChange={e=>change('category',e.target.value as ProjectInput['category'])}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Organization / team <span>(optional)</span><input maxLength={100} value={draft.organization} onChange={e=>change('organization',e.target.value)} placeholder="Only name organizations you may reference"/></label></div><label>Card summary<textarea maxLength={300} rows={2} value={draft.summary} onChange={e=>change('summary',e.target.value)} placeholder="What does this project make possible?"/></label><label>Project overview<textarea maxLength={6000} rows={5} value={draft.description} onChange={e=>change('description',e.target.value)} placeholder="Explain the problem, approach, and work delivered."/></label><label>Tools & technology<input value={draft.tools} maxLength={500} onChange={e=>change('tools',e.target.value)} placeholder="Python, SQL, Power BI"/></label></div>
 <div className="editor-section"><h3><span>02</span> Upload finished work</h3><ProjectAssetsEditor key={currentId||'new'} projectId={currentId} assets={assets} primaryId={draft.primaryAssetId} coverId={draft.coverAssetId} onPrimary={id=>change('primaryAssetId',id)} onCover={id=>change('coverAssetId',id)} onBusy={setUploadBusy} onAssets={next=>{setAssets(next);setItems(old=>old.map(p=>p.id===currentId?{...p,assets:next}:p));setDirty(true);setError('');setNotice('')}}/></div>
 <div className="editor-section"><h3><span>03</span> Evidence & presentation</h3><label>Workflow steps <span>one step per line</span><textarea rows={3} value={stepText} onChange={e=>{setStepText(e.target.value);setDirty(true)}}/></label><label>Outcome / what this demonstrates<textarea rows={3} maxLength={2000} value={draft.outcome} onChange={e=>change('outcome',e.target.value)}/></label><label>Context or limitations<textarea rows={2} maxLength={1000} value={draft.note} onChange={e=>change('note',e.target.value)}/></label><label className="editor-checkbox"><input type="checkbox" checked={draft.featured} onChange={e=>change('featured',e.target.checked)}/>Feature on the homepage</label></div>
 <div className="editor-actions"><p><b>{draft.status==='published'?'Published project':'Draft project'}</b><span>Drafts stay hidden. Publishing updates the main website.</span></p><div><button className="button outline" type="submit" value="draft" disabled={busy||uploadBusy}>{busy?<LoaderCircle size={15} className="spin"/>:<Save size={15}/>} Save draft</button><button className="button" type="submit" value="published" disabled={busy||uploadBusy}>{busy?<LoaderCircle size={15} className="spin"/>:<Send size={15}/>} Publish project</button></div></div>
 </form>}
 </section></div>
 {confirmSwitch&&<div className="unsaved-backdrop"><div role="dialog" aria-modal="true" aria-labelledby="unsaved-title" className="unsaved-dialog" onKeyDown={e=>{if(e.key==='Escape')setConfirmSwitch(null);if(e.key==='Tab'){const buttons=e.currentTarget.querySelectorAll('button');if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();(buttons[buttons.length-1] as HTMLButtonElement).focus()}else if(!e.shiftKey&&document.activeElement===buttons[buttons.length-1]){e.preventDefault();(buttons[0] as HTMLButtonElement).focus()}}}}><h2 id="unsaved-title">Keep working on this draft?</h2><p>You have unsaved edits. You can return to them or discard them to open another project.</p><button autoFocus className="button" onClick={()=>setConfirmSwitch(null)}>Keep editing</button><button className="text-button" onClick={()=>confirmSwitch()}>Discard unsaved edits</button></div></div>}
 </div></div>
}
