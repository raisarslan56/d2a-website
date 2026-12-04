import { eq } from 'drizzle-orm';
import { authorizeAdmin } from '@/lib/admin';
import { listPortfolio } from '@/lib/portfolio';
import { getDb } from '@/db';
import { portfolioAssets } from '@/db/schema';
import { assetBucket, publicAsset, validateUpload } from '@/lib/portfolio-assets';
import { MAX_FILES_PER_PROJECT, MAX_UPLOAD_BYTES } from '@/lib/upload-types';

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  const denied=await authorizeAdmin(request);if(denied)return denied;
  const {id}=await params;
  if(Number(request.headers.get('content-length'))>MAX_UPLOAD_BYTES+65536)return Response.json({error:'Files must be 25 MB or smaller.'},{status:413});
  try{
    if(!(await listPortfolio(true)).some(p=>p.id===id))return Response.json({error:'Save this project as a draft before uploading.'},{status:404});
    if((await getDb().select().from(portfolioAssets).where(eq(portfolioAssets.projectId,id))).length>=MAX_FILES_PER_PROJECT)return Response.json({error:'A project can contain up to '+MAX_FILES_PER_PROJECT+' files. Remove an unused attachment first.'},{status:400});
    let file;try{file=(await request.formData()).get('file');}catch{return Response.json({error:'Choose a file to upload.'},{status:400});}
    if(!(file instanceof File))return Response.json({error:'Choose a file to upload.'},{status:400});
    let validated;try{validated=await validateUpload(file);}catch(error){return Response.json({error:error instanceof Error?error.message:'Invalid file.'},{status:400});}
    const assetId=crypto.randomUUID(),storageKey='portfolio/'+id+'/'+assetId;
    const row={id:assetId,projectId:id,filename:validated.filename,kind:validated.kind,contentType:validated.contentType,size:validated.bytes.byteLength,storageKey,isPublished:false,createdAt:new Date().toISOString()};
    const bucket=assetBucket();await bucket.put(storageKey,validated.bytes,{httpMetadata:{contentType:validated.contentType}});
    try{await getDb().insert(portfolioAssets).values(row);}catch(error){await bucket.delete(storageKey);throw error;}
    return Response.json({asset:publicAsset(row)},{status:201,headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({error:'Upload could not be saved. Check the storage binding and migrations, then try again.'},{status:503});}
}
