import { eq, or } from 'drizzle-orm';
import { authorizeAdmin } from '@/lib/admin';
import { getDb } from '@/db';
import { portfolioAssets, portfolioProjects } from '@/db/schema';
import { assetBucket } from '@/lib/portfolio-assets';

export async function DELETE(request:Request,{params}:{params:Promise<{id:string}>}){
  const denied=await authorizeAdmin(request);if(denied)return denied;
  const {id}=await params;
  try{
    const asset=await getDb().select().from(portfolioAssets).where(eq(portfolioAssets.id,id)).get();
    if(!asset)return Response.json({error:'File not found.'},{status:404});
    const used=await getDb().select().from(portfolioProjects).where(or(eq(portfolioProjects.primaryAssetId,id),eq(portfolioProjects.coverAssetId,id))).get();
    if(used)return Response.json({error:'Choose a replacement dashboard or cover, save the project, then remove this file.'},{status:409});
    await assetBucket().delete(asset.storageKey);
    await getDb().delete(portfolioAssets).where(eq(portfolioAssets.id,id));
    return Response.json({removed:true});
  }catch{return Response.json({error:'Could not remove this attachment.'},{status:503});}
}
