import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { inquiries } from '@/db/schema';
import { inquirySchema } from '@/lib/inquiry';
import { sendInquiryNotification } from '@/lib/mail';
export async function POST(request:Request){
  const origin=request.headers.get('origin');
  if(origin && new URL(request.url).host!==new URL(origin).host) return Response.json({error:'Please submit from this website.'},{status:403});
  if(Number(request.headers.get('content-length')||0)>20000)return Response.json({error:'The brief is too large.'},{status:413});
  let input;try{input=await request.json()}catch{return Response.json({error:'Please check the form and try again.'},{status:400})}
  const parsed=inquirySchema.safeParse(input);
  if(!parsed.success)return Response.json({error:parsed.error.issues[0]?.message||'Please check your brief.'},{status:400});
  const d=parsed.data;const id='D2A-'+crypto.randomUUID().slice(0,8).toUpperCase();
  try{await getDb().insert(inquiries).values({id,name:d.name,email:d.email,company:d.company,services:JSON.stringify(d.services),description:d.description,timeline:d.timeline,budget:d.budget,createdAt:new Date().toISOString()})}
  catch{console.error('Inquiry persistence failed');return Response.json({error:'We couldn’t save your brief. Your entries are still here. Please try again.'},{status:503})}
  // The brief is saved first; the email notification is best-effort and never loses an inquiry.
  const emailStatus=await sendInquiryNotification({id,name:d.name,email:d.email,company:d.company,services:d.services,description:d.description,timeline:d.timeline,budget:d.budget});
  try{await getDb().update(inquiries).set({emailStatus}).where(eq(inquiries.id,id))}catch{/* status is informational */}
  return Response.json({id},{status:201});
}
