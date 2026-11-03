'use client';
import { useState } from 'react';
import Link from '@/components/site/link';
import { ArrowUpRight, Search } from 'lucide-react';
import { ProjectPreview } from './project-deliverable';
import type { PortfolioProject } from '@/lib/portfolio-schema';
export default function PortfolioGallery({projects,filterable=false}:{projects:PortfolioProject[];filterable?:boolean}){
 const [category,setCategory]=useState('All projects'),[query,setQuery]=useState('');
 const categories=['All projects',...new Set(projects.map(p=>p.category))];
 const filtered=projects.filter(p=>(category==='All projects'||p.category===category)&&`${p.title} ${p.summary} ${p.tools}`.toLowerCase().includes(query.toLowerCase()));
 return <>{filterable&&<><div className="portfolio-controls"><div className="filter-row">{categories.map(c=><button type="button" key={c} aria-pressed={category===c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="portfolio-search"><Search size={16}/><input aria-label="Search portfolio" placeholder="Search projects…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><p className="portfolio-count">{filtered.length} project{filtered.length===1?'':'s'} · Explore the work behind the ideas</p></>}
 <div className="projects-grid">{filtered.map(p=><Link key={p.id} href={`/projects/${p.slug}`} className="project-card"><ProjectPreview project={p}/><div className="project-meta"><span>{p.category}</span><ArrowUpRight size={21}/></div><h3>{p.title}</h3><p>{p.summary}</p>{p.organization&&<span className="project-organization">{p.organization}</span>}</Link>)}</div>
 {!filtered.length&&<div className="empty-inbox"><h2>{projects.length?'No projects found.':'Real work, ready to share.'}</h2><p>{projects.length?'Try a different category or search term.':'Published dashboards and reports will appear here when they are ready.'}</p>{projects.length>0&&<button type="button" className="button" onClick={()=>{setCategory('All projects');setQuery('')}}>Reset filters</button>}</div>}</>
}
