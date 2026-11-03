import { getDb } from '@/db';
import { portfolioProjects, portfolioAssets } from '@/db/schema';
import type { PortfolioProject } from '@/lib/portfolio-schema';

export function projectFromRow(row:typeof portfolioProjects.$inferSelect):PortfolioProject{return {...row,assets:[],steps:JSON.parse(row.steps),chartData:JSON.parse(row.chartData)} as PortfolioProject;}
export async function listPortfolio(includeDrafts=false){
  const map=new Map<string,PortfolioProject>();
  try{
    const [projects,assets]=await Promise.all([getDb().select().from(portfolioProjects),getDb().select().from(portfolioAssets)]);
    for(const row of projects){const project=projectFromRow(row);project.assets=assets.filter(a=>a.projectId===row.id&&(includeDrafts||a.isPublished)).map(({storageKey,...asset})=>asset as import('./portfolio-schema').PortfolioAsset);map.set(row.id,project);}
  }
  catch(error){console.error('Portfolio storage unavailable.');if(includeDrafts)throw error;return [];}
  return [...map.values()].filter(p=>includeDrafts||(p.status==='published'&&p.assets.some(a=>a.id===p.primaryAssetId&&a.kind!=='download'))).sort((a,b)=>Number(b.featured)-Number(a.featured)||b.updatedAt.localeCompare(a.updatedAt));
}
export async function findPublishedProject(slug:string){return (await listPortfolio()).find(p=>p.slug===slug);}
