import type { Metadata } from 'next';
import { CTA, Eyebrow } from '@/components/site/shared';
import PortfolioGallery from '@/components/site/portfolio-gallery';
import { listPortfolio } from '@/lib/portfolio';
export const metadata:Metadata={title:'Projects & portfolio'};
export const dynamic='force-dynamic';
export default async function Work(){const projects=await listPortfolio();return <><section className="page-hero"><div className="container"><Eyebrow>OUR PORTFOLIO</Eyebrow><div className="page-hero-grid"><h1>Intelligence.<br/>Made visible.</h1><p>Explore the work through dashboards,<br/>visualizations, and practical project stories.<br/>A closer look at data turned into action.</p></div></div></section><section className="section work-list"><div className="container"><PortfolioGallery projects={projects} filterable/><div className="evidence-note"><span>CONTEXT MATTERS</span><p>Each project describes its scope, methodology, and limitations. Dashboards and reports are the original files uploaded by the project team. HTML exports may be interactive; PDF reports and images retain their original content.</p></div></div></section><CTA/></>}
