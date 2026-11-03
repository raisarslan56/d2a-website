import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { portfolioAssets, portfolioProjects } from '@/db/schema';
import { adminAccess } from '@/lib/admin';
import { assetBucket, DASHBOARD_CSP } from '@/lib/portfolio-assets';

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  try{
    const asset=await getDb().select().from(portfolioAssets).where(eq(portfolioAssets.id,id)).get();
    if(!asset)return new Response('File not found.',{status:404,headers:{'Cache-Control':'private, no-store'}});
    const project=await getDb().select().from(portfolioProjects).where(eq(portfolioProjects.id,asset.projectId)).get();
    if(!(await adminAccess(request)).allowed&&(!project||project.status!=='published'||!project.primaryAssetId||!asset.isPublished))return new Response('File not found.',{status:404,headers:{'Cache-Control':'private, no-store'}});
    const bucket=assetBucket();
    let object;try{object=await bucket.get(asset.storageKey,{range:request.headers});}catch{return new Response('Requested range is unavailable.',{status:416,headers:{'Cache-Control':'private, no-store','Content-Range':'bytes */'+asset.size}});}
    if(!object)return new Response('File not found.',{status:404,headers:{'Cache-Control':'private, no-store'}});
    const download=new URL(request.url).searchParams.get('download')==='1'||asset.kind==='download';
    const headers=new Headers({'Content-Type':asset.contentType,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Accept-Ranges':'bytes','ETag':object.httpEtag,'Cross-Origin-Resource-Policy':'same-origin'});
    if(download){headers.set('Content-Disposition',"attachment; filename=\""+asset.filename.replace(/[^\x20-\x7e]|["\\]/g,'_')+"\"; filename*=UTF-8''"+encodeURIComponent(asset.filename));headers.set('Content-Type','application/octet-stream');}
    else if(asset.kind==='html'){headers.set('Content-Security-Policy',DASHBOARD_CSP);headers.set('Cross-Origin-Resource-Policy','cross-origin');}
    const range=object.range as {offset?:number;length?:number}|undefined;
    const partial=!!request.headers.get('range')&&range?.offset!==undefined&&range?.length!==undefined;
    if(partial){headers.set('Content-Range','bytes '+range!.offset+'-'+(range!.offset!+range!.length!-1)+'/'+object.size);headers.set('Content-Length',String(range!.length));}else headers.set('Content-Length',String(object.size));
    return new Response(object.body,{status:partial?206:200,headers});
  }catch{return new Response('File storage is temporarily unavailable.',{status:503,headers:{'Cache-Control':'private, no-store'}});}
}
export async function HEAD(request:Request,context:{params:Promise<{id:string}>}){const response=await GET(request,context);return new Response(null,{status:response.status,headers:response.headers});}
