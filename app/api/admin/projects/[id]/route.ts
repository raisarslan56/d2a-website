import { eq } from 'drizzle-orm';
import { validateProjectAssets } from '@/lib/portfolio-assets';
import { authorizeAdmin } from '@/lib/admin';
import { listPortfolio } from '@/lib/portfolio';
import { getDb } from '@/db';
import { portfolioProjects, portfolioAssets } from '@/db/schema';
import { projectSchema } from '@/lib/portfolio-schema';
export async function PUT(request:Request,{params}:{params:Promise<{id:string}>}){
 const denied=await authorizeAdmin(request);if(denied)return denied;
 const {id}=await params;
 let body;try{const raw=await request.text();if(raw.length>30000)return Response.json({error:'Project is too large.'},{status:413});body=JSON.parse(raw)}catch{return Response.json({error:'Invalid project request.'},{status:400})}
 const parsed=projectSchema.safeParse(body);if(!parsed.success)return Response.json({error:parsed.error.issues[0].message},{status:400});
 try{const all=await listPortfolio(true),existing=all.find(x=>x.id===id);if(!existing)return Response.json({error:'Project not found.'},{status:404});
 const p=parsed.data;if(all.some(x=>x.slug===p.slug&&x.id!==id))return Response.json({error:'That project URL is already in use.'},{status:409});
 const invalidAsset=await validateProjectAssets(p,id);if(invalidAsset)return Response.json({error:invalidAsset},{status:400});
 const now=new Date().toISOString(),values={...p,id,steps:JSON.stringify(p.steps),chartData:JSON.stringify(p.chartData),createdAt:existing.createdAt,updatedAt:now};
 const db=getDb();await db.batch([db.insert(portfolioProjects).values(values).onConflictDoUpdate({target:portfolioProjects.id,set:values}),db.update(portfolioAssets).set({isPublished:p.status==='published'}).where(eq(portfolioAssets.projectId,id))]);
 return Response.json({project:{...p,id,assets:existing.assets.map(a=>({...a,isPublished:p.status==='published'})),createdAt:existing.createdAt,updatedAt:now}});
 }catch{return Response.json({error:'Could not save this project. Your changes are still in the editor.'},{status:503})}
}
