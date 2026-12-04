'use client';
import { useRef, useState } from 'react';
import { Upload, FileText, LoaderCircle } from 'lucide-react';
import type { PortfolioAsset } from '@/lib/portfolio-schema';
import { assetUrl, fileSize, MAX_UPLOAD_BYTES, UPLOAD_ACCEPT } from '@/lib/upload-types';
import './deliverables.css';

type Props={projectId:string|null;assets:PortfolioAsset[];primaryId:string|null;coverId:string|null;onPrimary:(id:string|null)=>void;onCover:(id:string|null)=>void;onAssets:(assets:PortfolioAsset[])=>void;onBusy:(busy:boolean)=>void};
export default function ProjectAssetsEditor({projectId,assets,primaryId,coverId,onPrimary,onCover,onAssets,onBusy}:Props){
  const [file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const input=useRef<HTMLInputElement>(null);
  async function upload(){
    if(!projectId||!file)return;setError('');setNotice('');
    if(file.size>MAX_UPLOAD_BYTES){setError('Files must be 25 MB or smaller.');return;}
    setBusy(true);onBusy(true);
    try{const form=new FormData();form.append('file',file);const response=await fetch('/api/admin/projects/'+projectId+'/assets',{method:'POST',body:form});const data=await response.json() as {asset?:PortfolioAsset;error?:string};if(!response.ok||!data.asset)throw new Error(data.error||'Upload failed.');onAssets([...assets,data.asset]);if(!primaryId&&data.asset.kind!=='download')onPrimary(data.asset.id);setFile(null);if(input.current)input.current.value='';setNotice('File uploaded privately. Choose the primary deliverable and publish when ready.');}
    catch(error){setError(error instanceof Error?error.message:'Upload failed. Your selected file is still available to retry.');}
    finally{setBusy(false);onBusy(false);}
  }
  async function remove(asset:PortfolioAsset){
    if(!window.confirm('Permanently remove '+asset.filename+'? Download a copy first if you need it.'))return;
    setError('');setNotice('');setBusy(true);onBusy(true);
    try{const response=await fetch('/api/admin/assets/'+asset.id,{method:'DELETE'});const data=await response.json() as {error?:string};if(!response.ok)throw new Error(data.error||'Could not remove file.');onAssets(assets.filter(a=>a.id!==asset.id));if(primaryId===asset.id)onPrimary(null);if(coverId===asset.id)onCover(null);setNotice('Attachment removed.');}
    catch(error){setError(error instanceof Error?error.message:'Could not remove file.');}
    finally{setBusy(false);onBusy(false);}
  }
  return <>
    <p className="upload-guidance">Upload your finished dashboard or report. Your original file is displayed to clients. New uploads stay private until you publish the project.</p>
    {!projectId?<p className="upload-guidance">First enter a title and URL, then select <strong>Save draft</strong> to enable uploads.</p>:<div className="asset-uploader">
      <label>Choose a deliverable<input ref={input} type="file" accept={UPLOAD_ACCEPT||undefined} disabled={busy} onChange={event=>{setFile(event.target.files?.[0]||null);setError('');setNotice('');}}/></label>
      <p>Any file type is accepted. HTML, PDF, PNG, JPG, WebP and GIF preview on the website; every other format (Excel, Word, PowerPoint, CSV, ZIP, PBIX, notebooks, code…) is offered as a download. Up to 25 MB per file and 30 files per project.</p>
      <button type="button" className="button small" disabled={busy||!file} onClick={upload}>{busy?<LoaderCircle size={15} className="spin"/>:<Upload size={15}/>} {busy?'Saving file…':'Upload file'}</button>
    </div>}
    {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="upload-guidance" role="status">{notice}</p>}
    {assets.length>0&&<>
      <div className="field-pair"><label>Primary client dashboard *<select value={primaryId||''} disabled={busy} onChange={event=>onPrimary(event.target.value||null)}><option value="">Select a finished dashboard or report</option>{assets.filter(a=>a.kind!=='download').map(a=><option key={a.id} value={a.id}>{a.filename}</option>)}</select></label>
      <label>Portfolio cover image <span>(optional)</span><select value={coverId||''} disabled={busy} onChange={event=>onCover(event.target.value||null)}><option value="">Use the original deliverable preview</option>{assets.filter(a=>a.kind==='image').map(a=><option key={a.id} value={a.id}>{a.filename}</option>)}</select></label></div>
      <div className="upload-file-list">{assets.map(asset=><div key={asset.id} className="upload-file-row"><FileText size={18}/><div><strong>{asset.filename}</strong><small>{fileSize(asset.size)} · {asset.kind.toUpperCase()} · {asset.isPublished?'Published file':'Private upload'}</small></div><a href={assetUrl(asset.id)} target="_blank" rel="noopener noreferrer">Open</a><a href={assetUrl(asset.id,true)} download={asset.filename}>Download</a><button type="button" disabled={busy} onClick={()=>remove(asset)}>Remove</button></div>)}</div>
    </>}
    <p className="upload-guidance">For HTML, upload a self-contained UTF-8 export with its data and images embedded. Python notebooks, Streamlit servers and Power BI PBIX files need an exported HTML/PDF/image preview; the source file can be attached for download.</p>
  </>;
}
