'use client';
import { useRef, useState } from 'react';
import { Download, ExternalLink, FileText, Maximize2 } from 'lucide-react';
import type { PortfolioProject } from '@/lib/portfolio-schema';
import { assetUrl, fileSize } from '@/lib/upload-types';
import './deliverables.css';

export function ProjectPreview({project}:{project:PortfolioProject}){
  const primary=project.assets.find(a=>a.id===project.primaryAssetId);
  const cover=project.assets.find(a=>a.id===project.coverAssetId&&a.kind==='image')||(primary?.kind==='image'?primary:null);
  return <div className="deliverable-card-preview">
    {cover?<img src={assetUrl(cover.id)} alt={'Dashboard preview for '+project.title} loading="lazy"/>:(primary?.kind==='html'||primary?.kind==='pdf')?<iframe src={assetUrl(primary.id)+(primary.kind==='pdf'?'#page=1&toolbar=0&navpanes=0':'')} title={project.title+' deliverable preview'} sandbox={primary.kind==='html'?'allow-scripts':undefined} loading="lazy" tabIndex={-1} aria-hidden="true"/>:<div className="deliverable-file-cover"><FileText size={45}/><strong>FINISHED DELIVERABLE</strong><span>{primary?.filename||'Upload a finished dashboard or report'}</span></div>}
    {primary&&<span className="deliverable-type-label">{primary.kind==='html'?'INTERACTIVE DASHBOARD':primary.kind==='pdf'?'ORIGINAL PDF REPORT':'PROJECT IMAGE'}</span>}
  </div>;
}

export default function ProjectDeliverable({project}:{project:PortfolioProject}){
  const previewable=project.assets.filter(a=>a.kind!=='download');
  const [selected,setSelected]=useState(project.primaryAssetId||previewable[0]?.id||'');
  const [screenError,setScreenError]=useState('');
  const viewer=useRef<HTMLDivElement>(null);
  const asset=previewable.find(a=>a.id===selected)||previewable[0];
  if(!asset)return project.assets.length?<section className="project-deliverable" aria-label="Project files"><div className="deliverable-downloads"><h3>Project files</h3>{project.assets.map(a=><a key={a.id} href={assetUrl(a.id,true)} download={a.filename}><FileText size={18}/><span>{a.filename}<small>{fileSize(a.size)} · Download</small></span><Download size={16}/></a>)}</div></section>:<div className="deliverable-empty"><FileText size={35}/><h3>Add your finished work.</h3><p>Upload an HTML dashboard, PDF report, image or any other file.</p></div>;
  return <section className="project-deliverable" aria-label="Original project deliverables">
    <div className="deliverable-toolbar"><div><span>ORIGINAL PROJECT DELIVERABLE</span><h2>{asset.filename}</h2><p>{asset.kind.toUpperCase()} · {fileSize(asset.size)}</p></div><div className="deliverable-actions">
      <a href={assetUrl(asset.id)} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/>Open file</a>
      <a href={assetUrl(asset.id,true)} download={asset.filename}><Download size={15}/>Download</a>
      <button type="button" onClick={()=>{setScreenError('');if(!viewer.current?.requestFullscreen){setScreenError('Full screen is unavailable in this browser. Use Open file instead.');return;}viewer.current.requestFullscreen().catch(()=>setScreenError('Full screen is unavailable in this browser. Use Open file instead.'));}}><Maximize2 size={15}/>Full screen</button>
    </div></div>
    {previewable.length>1&&<div className="deliverable-tabs" aria-label="Choose a project file">{previewable.map(a=><button key={a.id} type="button" aria-pressed={a.id===asset.id} onClick={()=>setSelected(a.id)}>{a.filename}</button>)}</div>}
    {screenError&&<p className="deliverable-help" role="status">{screenError}</p>}
    <div ref={viewer} className={'deliverable-viewer '+asset.kind}>
      {asset.kind==='image'?<img src={assetUrl(asset.id)} alt={project.title+' — '+asset.filename}/>:asset.kind==='html'?<iframe key={asset.id} src={assetUrl(asset.id)} title={project.title+' — interactive dashboard'} sandbox="allow-scripts allow-downloads" loading="lazy"/>:<iframe key={asset.id} src={assetUrl(asset.id)+'#view=FitH'} title={project.title+' — PDF report'} loading="lazy"/>}
    </div>
    <p className="deliverable-help">{asset.kind==='html'?'Interact with the dashboard above. Self-contained HTML exports work best.':asset.kind==='pdf'?'This is the original uploaded PDF. If your browser does not show it here, use Open file or Download.':'The image above is the original project upload.'}</p>
    <div className="deliverable-downloads"><h3>Project files</h3>{project.assets.map(a=><a key={a.id} href={assetUrl(a.id,true)} download={a.filename}><FileText size={18}/><span>{a.filename}<small>{fileSize(a.size)} · {a.kind==='download'?'Download attachment':a.kind.toUpperCase()}</small></span><Download size={16}/></a>)}</div>
  </section>;
}
