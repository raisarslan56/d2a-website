import { z } from 'zod';
export const categories = ['Data science', 'Analytics & BI', 'Data engineering', 'Machine learning', 'NLP & AI', 'AI automation'] as const;
export const projectSchema = z.object({
  slug: z.string().trim().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words separated by single hyphens.'),
  title: z.string().trim().min(3, 'Add a project title.').max(120),
  category: z.enum(categories),
  summary: z.string().trim().max(300),
  description: z.string().trim().max(6000),
  organization: z.string().trim().max(100).default(''),
  tools: z.string().trim().max(500).default(''),
  outcome: z.string().trim().max(2000).default(''),
  note: z.string().trim().max(1000).default(''),
  steps: z.array(z.string().trim().min(1).max(300)).max(8),
  chartType: z.enum(['bars', 'line', 'scatter']),
  chartTitle: z.string().trim().max(100),
  chartData: z.array(z.object({label:z.string().trim().min(1).max(50),value:z.number().finite().min(0).max(1000000000)})).max(12),
  isSample: z.boolean().default(true),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published']),
  primaryAssetId: z.string().uuid().nullable().default(null),
  coverAssetId: z.string().uuid().nullable().default(null),
}).superRefine((p,ctx)=>{
 if(p.status==='published'){
  if(p.summary.length<15)ctx.addIssue({code:'custom',path:['summary'],message:'Published projects need a summary of at least 15 characters.'});
  if(p.description.length<30)ctx.addIssue({code:'custom',path:['description'],message:'Published projects need an overview of at least 30 characters.'});
  if(!p.primaryAssetId)ctx.addIssue({code:'custom',path:['primaryAssetId'],message:'Upload a finished HTML dashboard, PDF or image and choose it as the primary deliverable before publishing.'});
 }
});
export type ProjectInput = z.infer<typeof projectSchema>;
export type PortfolioAsset = {id:string;projectId:string;filename:string;contentType:string;kind:'html'|'pdf'|'image'|'download';size:number;createdAt:string;isPublished:boolean};
export type PortfolioProject = ProjectInput & {id:string;createdAt:string;updatedAt:string;assets:PortfolioAsset[]};
