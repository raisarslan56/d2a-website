import type { Metadata } from 'next';
import Link from 'next/link';
import { adminAccess } from '@/lib/admin';
import AdminPortfolio from '@/components/site/admin-portfolio';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Portfolio studio'};
export default async function Admin(){const access=await adminAccess();if(!access.allowed)return <section className="section"><div className="container admin-locked"><span className="eyebrow">D2A / RESTRICTED WORKSPACE</span><h1>Portfolio studio.</h1><p>Sign in with the authorized administrator account to manage project drafts and publishing.</p><a className="button" href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">Sign in with ChatGPT ↗</a><Link className="text-link" href="/work">Return to the portfolio</Link></div></section>;return <AdminPortfolio local={access.local}/>}
