import { headers } from 'next/headers';
import { env } from 'cloudflare:workers';
export async function adminAccess(request?:Request){
  const h=request?.headers??await headers();
  const host=h.get('host')||h.get('x-forwarded-host')||'';
  let hostname='';try{hostname=new URL('http://'+host).hostname}catch{}
  // This branch is eliminated from production builds. It only serves local development.
  if(process.env.NODE_ENV==='development'&&['localhost','127.0.0.1','[::1]','terminal.local'].includes(hostname))return {allowed:true,local:true};
  const configured=((env as Cloudflare.Env).ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  const email=h.get('oai-authenticated-user-email')?.toLowerCase();
  const id=h.get('oai-authenticated-user-id');
  return {allowed:!!id&&!!email&&configured.includes(email),local:false};
}
export async function authorizeAdmin(request:Request){
  if(!(await adminAccess(request)).allowed)return Response.json({error:'Administrator access required.'},{status:403});
  const origin=request.headers.get('origin');
  if(origin){try{if(new URL(origin).origin!==new URL(request.url).origin)return Response.json({error:'Invalid request origin.'},{status:403});}catch{return Response.json({error:'Invalid request origin.'},{status:403});}}
  return null;
}
