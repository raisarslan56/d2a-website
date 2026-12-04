import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { portfolioAssets } from '@/db/schema';
import { MAX_UPLOAD_BYTES } from '@/lib/upload-types';
import type { PortfolioAsset, ProjectInput } from '@/lib/portfolio-schema';

export function assetBucket(){if(!env.BUCKET)throw new Error('File storage is unavailable.');return env.BUCKET;}
export function publicAsset(row:typeof portfolioAssets.$inferSelect):PortfolioAsset{const {storageKey,...asset}=row;return asset as PortfolioAsset;}
export async function validateProjectAssets(project:ProjectInput,id:string){
  const assets=await getDb().select().from(portfolioAssets).where(eq(portfolioAssets.projectId,id));
  if(project.primaryAssetId&&!assets.some(a=>a.id===project.primaryAssetId&&a.kind!=='download'))return 'Choose a dashboard, PDF or image uploaded to this project.';
  if(project.coverAssetId&&!assets.some(a=>a.id===project.coverAssetId&&a.kind==='image'))return 'The cover must be an image uploaded to this project.';
  return null;
}

export async function validateUpload(file:File){
  if(!file.size||file.size>MAX_UPLOAD_BYTES)throw new Error('Choose a non-empty file up to 25 MB.');
  const filename=file.name.split(/[\\/]/).pop()!.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,180);
  const extension=filename.split('.').pop()?.toLowerCase();
  const formats:Record<string,{kind:PortfolioAsset['kind'];contentType:string}>={
    html:{kind:'html',contentType:'text/html; charset=utf-8'},htm:{kind:'html',contentType:'text/html; charset=utf-8'},
    pdf:{kind:'pdf',contentType:'application/pdf'},png:{kind:'image',contentType:'image/png'},jpg:{kind:'image',contentType:'image/jpeg'},jpeg:{kind:'image',contentType:'image/jpeg'},webp:{kind:'image',contentType:'image/webp'},gif:{kind:'image',contentType:'image/gif'},
    csv:{kind:'download',contentType:'text/csv; charset=utf-8'},xlsx:{kind:'download',contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},pptx:{kind:'download',contentType:'application/vnd.openxmlformats-officedocument.presentationml.presentation'},pbix:{kind:'download',contentType:'application/octet-stream'},zip:{kind:'download',contentType:'application/zip'},
  };
  // Any other extension is accepted and served only as a download (never rendered inline).
  const format=(extension&&formats[extension])||{kind:'download' as const,contentType:'application/octet-stream'};
  if(!filename)throw new Error('This file needs a name.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const starts=(...values:number[])=>values.every((v,i)=>bytes[i]===v);
  if(extension==='pdf'&&!starts(37,80,68,70,45))throw new Error('This file does not contain a PDF document.');
  if(extension==='png'&&!starts(137,80,78,71,13,10,26,10))throw new Error('This file does not contain a PNG image.');
  if((extension==='jpg'||extension==='jpeg')&&!starts(255,216,255))throw new Error('This file does not contain a JPEG image.');
  if(extension==='gif'&&!starts(71,73,70,56))throw new Error('This file does not contain a GIF image.');
  if(extension==='webp'&&(!starts(82,73,70,70)||new TextDecoder().decode(bytes.slice(8,12))!=='WEBP'))throw new Error('This file does not contain a WebP image.');
  if(['zip','xlsx','pptx','pbix'].includes(extension!)&&!starts(80,75))throw new Error('This file does not match its expected archive format.');
  if(format.kind==='html'||extension==='csv'){
    let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw new Error('Export text files using UTF-8 encoding.');}
    if(text.includes('\0'))throw new Error('This text file contains invalid binary data.');
    if(format.kind==='html'&&!/<(?:!doctype\s+html|html\b|body\b|div\b)/i.test(text))throw new Error('Choose an exported HTML dashboard.');
  }
  return {filename,...format,bytes};
}

// HTTP-level sandbox also protects visitors who open an HTML file directly.
export const DASHBOARD_CSP="sandbox allow-scripts allow-downloads; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: https://cdn.plot.ly https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.bokeh.org; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src data: blob: https:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
