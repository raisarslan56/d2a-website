import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const require=createRequire(import.meta.url);
const wranglerRequire=createRequire(require.resolve('wrangler/package.json'));
const {Miniflare}=wranglerRequire('miniflare');
const {build}=wranglerRequire('esbuild');
const temp=await mkdtemp(path.join(tmpdir(),'d2a-upload-check-'));
let worker;
try{
 const source=`
 import {GET as library,POST as create} from './app/api/admin/projects/route.ts';
 import {PUT as update} from './app/api/admin/projects/[id]/route.ts';
 import {POST as upload} from './app/api/admin/projects/[id]/assets/route.ts';
 import {DELETE as remove} from './app/api/admin/assets/[id]/route.ts';
 import {GET as file} from './app/api/portfolio-assets/[id]/route.ts';
 import {listPortfolio} from './lib/portfolio.ts';
 export default {async fetch(request){const url=new URL(request.url);const p=url.pathname.split('/');
 if(url.pathname==='/public')return Response.json(await listPortfolio());
 if(url.pathname==='/api/admin/projects')return request.method==='POST'?create(request):library(request);
 if(p[3]==='projects'&&p[4]){const ctx={params:Promise.resolve({id:p[4]})};return p[5]==='assets'?upload(request,ctx):update(request,ctx);}
 if(p[3]==='assets')return remove(request,{params:Promise.resolve({id:p[4]})});
 if(p[2]==='portfolio-assets')return file(request,{params:Promise.resolve({id:p[3]})});
 return new Response('Not found',{status:404});}};`;
 const compiled=await build({stdin:{contents:source,resolveDir:root,loader:'ts'},bundle:true,format:'esm',platform:'neutral',conditions:['workerd','browser','import'],write:false,external:['cloudflare:workers','node:*'],alias:{'@':root},define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'unused-next-headers',setup(builder){builder.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'unused-next'}));builder.onLoad({filter:/.*/,namespace:'unused-next'},()=>({contents:'export async function headers(){throw new Error("A Request is required in API tests");}'}));}}]});
 worker=new Miniflare({modules:true,script:compiled.outputFiles[0].text,compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{ADMIN_EMAILS:'admin@example.test'}});
 const db=await worker.getD1Database('DB');
 for(const name of (await readdir(path.join(root,'drizzle'))).filter(n=>n.endsWith('.sql')).sort()){
  const sql=await readFile(path.join(root,'drizzle',name),'utf8');
  for(const statement of sql.replaceAll('--> statement-breakpoint','').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(statement).run();
 }
 const admin={'oai-authenticated-user-id':'test-admin','oai-authenticated-user-email':'admin@example.test'};
 const call=async(url,options={},authenticated=true)=>{
   let body=options.body;const headers={...(authenticated?admin:{}),...options.headers};
   if(body instanceof FormData){const request=new Request('https://d2a.test'+url,{method:'POST',body});headers['Content-Type']=request.headers.get('Content-Type');body=new Uint8Array(await request.arrayBuffer());}
   return worker.dispatchFetch('https://d2a.test'+url,{...options,body,headers});
 };
 const input={slug:'original-dashboard-test',title:'Original dashboard upload',category:'Analytics & BI',summary:'A finished dashboard with real project evidence.',description:'This test checks publication of an original dashboard file and private drafts.',organization:'',tools:'HTML',outcome:'',note:'',steps:[],chartType:'bars',chartTitle:'',chartData:[],isSample:false,featured:true,status:'draft',primaryAssetId:null,coverAssetId:null};
 const json={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)};
 assert.equal((await call('/api/admin/projects',json,false)).status,403);
 assert.equal((await call('/api/admin/projects',{...json,headers:{...json.headers,Origin:'null'}})).status,403);
 let response=await call('/api/admin/projects',json);assert.equal(response.status,201,await response.clone().text());let project=(await response.json()).project;
 const uploadFile=async(name,contents,type)=>{const form=new FormData();form.append('file',new File([contents],name,{type}));return call('/api/admin/projects/'+project.id+'/assets',{method:'POST',body:form});};
 response=await uploadFile('dashboard.html','<!doctype html><html><body><h1>Actual uploaded dashboard</h1><button onclick="this.textContent=123">Inspect</button></body></html>','text/html');assert.equal(response.status,201,await response.clone().text());const html=(await response.json()).asset;
 assert.equal(html.isPublished,false);assert(!('storageKey' in html));
 const otherResponse=await call('/api/admin/projects',{...json,body:JSON.stringify({...input,slug:'another-private-project',title:'Another private project'})});assert.equal(otherResponse.status,201);const other=(await otherResponse.json()).project;
 assert.equal((await call('/api/admin/projects/'+other.id,{method:'PUT',headers:json.headers,body:JSON.stringify({...input,slug:other.slug,status:'published',primaryAssetId:html.id})})).status,400,'files cannot be attached to another project');
 response=await uploadFile('dashboard-cover.png',Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3ioAAAAASUVORK5CYII=','base64'),'image/png');assert.equal(response.status,201);const image=(await response.json()).asset;
 assert.equal((await call('/api/portfolio-assets/'+image.id,{},false)).status,404);

 const hiddenResponse=await call('/api/portfolio-assets/'+html.id,{},false);assert.equal(hiddenResponse.status,404);assert.match(hiddenResponse.headers.get('Cache-Control'),/no-store/);
 response=await call('/api/portfolio-assets/'+html.id);assert.equal(response.status,200);assert.match(await response.text(),/Actual uploaded dashboard/);assert.match(response.headers.get('Content-Security-Policy'),/sandbox allow-scripts/);assert(!response.headers.get('Content-Security-Policy').includes('allow-same-origin'));
 assert.equal((await call('/api/admin/projects/'+project.id,{method:'PUT',headers:json.headers,body:JSON.stringify({...input,status:'published'})})).status,400);
 const publish={...input,status:'published',primaryAssetId:html.id,coverAssetId:image.id};
 response=await call('/api/admin/projects/'+project.id,{method:'PUT',headers:json.headers,body:JSON.stringify(publish)});assert.equal(response.status,200,await response.clone().text());
 assert.equal((await call('/public',{},false)).status,200);let publicProjects=await (await call('/public',{},false)).json();assert.equal(publicProjects.length,1);assert.equal(publicProjects[0].assets.length,2);
 assert.equal((await call('/api/portfolio-assets/'+html.id,{},false)).status,200);
 response=await uploadFile('final-report.pdf','%PDF-1.4\nOriginal uploaded report for test\n%%EOF','application/pdf');assert.equal(response.status,201,await response.clone().text());const pdf=(await response.json()).asset;
 response=await uploadFile('project-data.csv','Metric,Value\nRevenue,125','text/csv');assert.equal(response.status,201);const csv=(await response.json()).asset;assert.equal(csv.kind,'download');
 assert.match((await call('/api/portfolio-assets/'+csv.id)).headers.get('Content-Disposition'),/^attachment;/);
 assert.equal((await call('/api/portfolio-assets/'+csv.id,{},false)).status,404);

 assert.equal((await call('/api/portfolio-assets/'+pdf.id,{},false)).status,404,'new upload to published project must remain private');
 publicProjects=await (await call('/public',{},false)).json();assert.equal(publicProjects[0].assets.length,2,'unpublished attachments cannot leak');
 response=await call('/api/portfolio-assets/'+pdf.id,{headers:{Range:'bytes=0-4'}});assert.equal(response.status,206);assert.equal(await response.text(),'%PDF-');
 assert.equal((await uploadFile('bad.pdf','not a pdf','application/pdf')).status,400);
 assert.equal((await uploadFile('bad.svg','<svg/>','image/svg+xml')).status,400);
 assert.equal((await uploadFile('large.html',new Uint8Array(10*1024*1024+1),'text/html')).status,400);
 const form=new FormData();form.append('file',new File(['<html></html>'],'denied.html',{type:'text/html'}));assert.equal((await call('/api/admin/projects/'+project.id+'/assets',{method:'POST',body:form},false)).status,403);
 assert.equal((await call('/api/admin/assets/'+html.id,{method:'DELETE'})).status,409,'primary file cannot be deleted');
 response=await call('/api/admin/projects/'+project.id,{method:'PUT',headers:json.headers,body:JSON.stringify({...publish,primaryAssetId:pdf.id})});assert.equal(response.status,200);
 assert.equal((await call('/api/portfolio-assets/'+pdf.id,{},false)).status,200);
 response=await call('/api/portfolio-assets/'+pdf.id+'?download=1',{},false);assert.match(response.headers.get('Content-Disposition'),/^attachment;/);
 response=await call('/api/admin/projects/'+project.id,{method:'PUT',headers:json.headers,body:JSON.stringify({...publish,status:'draft',primaryAssetId:pdf.id})});assert.equal(response.status,200);
 assert.equal((await call('/api/portfolio-assets/'+pdf.id,{},false)).status,404);
 assert.equal((await (await call('/public',{},false)).json()).length,0);
 assert.equal((await call('/api/admin/assets/'+html.id,{method:'DELETE'})).status,200);
 assert.equal((await call('/api/portfolio-assets/'+html.id)).status,404);
 console.log('PASS: real D1/R2 upload, HTML and PDF bytes, range requests, download headers, private drafts, publish/unpublish, hidden pending attachments, validation, access checks and deletion protection.');
}finally{await worker?.dispose();await rm(temp,{recursive:true,force:true});}
