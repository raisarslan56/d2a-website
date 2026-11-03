import { validateProjectAssets } from '@/lib/portfolio-assets';
import { authorizeAdmin } from '@/lib/admin';
import { listPortfolio } from '@/lib/portfolio';
import { getDb } from '@/db';
import { portfolioProjects } from '@/db/schema';
import { projectSchema } from '@/lib/portfolio-schema';
export async function GET(request:Request){const denied=await authorizeAdmin(request);if(denied)return denied;try{return Response.json({projects:await listPortfolio(true)},{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({error:'Portfolio database unavailable. Apply local migrations before using the editor.'},{status:503})}}
export async function POST(request:Request){
  const denied=await authorizeAdmin(request);if(denied)return denied;
  let body;try{body=await request.text();if(body.length>30000)return Response.json({error:'Project is too large.'},{status:413});body=JSON.parse(body)}catch{return Response.json({error:'Invalid project request.'},{status:400})}
  const parsed=projectSchema.safeParse(body);if(!parsed.success)return Response.json({error:parsed.error.issues[0].message},{status:400});
  const p=parsed.data,id=crypto.randomUUID(),now=new Date().toISOString();
  try{if((await listPortfolio(true)).some(x=>x.slug===p.slug))return Response.json({error:'That project URL is already in use.'},{status:409});
    const invalidAsset=await validateProjectAssets(p,id);if(invalidAsset)return Response.json({error:invalidAsset},{status:400});
    await getDb().insert(portfolioProjects).values({...p,id,steps:JSON.stringify(p.steps),chartData:JSON.stringify(p.chartData),createdAt:now,updatedAt:now});
    return Response.json({project:{...p,id,assets:[],createdAt:now,updatedAt:now}},{status:201});
  }catch{return Response.json({error:'Could not save the project. Please try again.'},{status:503})}
}
