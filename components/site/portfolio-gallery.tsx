'use client';
import { useState } from 'react';
import Link from '@/components/site/link';
import { Search } from 'lucide-react';
import PortfolioThumb from './portfolio-thumb';
import type { PortfolioProject } from '@/lib/portfolio-schema';
import './portfolio-gallery.css';

export default function PortfolioGallery({projects,filterable=false}:{projects:PortfolioProject[];filterable?:boolean}){
 const [category,setCategory]=useState('All projects'),[query,setQuery]=useState('');
 const categories=['All projects',...new Set(projects.map(p=>p.category))];
 const filtered=projects.filter(p=>(category==='All projects'||p.category===category)&&`${p.title} ${p.summary} ${p.tools}`.toLowerCase().includes(query.toLowerCase()));
 return <>{filterable&&projects.length>0&&<><div className="portfolio-controls"><div className="filter-row">{categories.map(c=><button type="button" key={c} aria-pressed={category===c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="portfolio-search"><Search size={16}/><input aria-label="Search portfolio" placeholder="Search projects…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><p className="portfolio-count">{filtered.length} project{filtered.length===1?'':'s'}</p></>}
 <div className="pf-grid">{filtered.map(p=><Link key={p.id} href={`/projects/${p.slug}`} className="pf-card"><PortfolioThumb project={p}/><h3 className="pf-title">{p.title}</h3>{p.tools&&<p className="pf-tools">{p.tools}</p>}</Link>)}</div>
 {!filtered.length&&<div className="empty-inbox"><h2>{projects.length?'No projects found.':'Real work, ready to share.'}</h2><p>{projects.length?'Try a different category or search term.':'Published dashboards and reports will appear here when they are ready.'}</p>{projects.length>0&&<button type="button" className="button" onClick={()=>{setCategory('All projects');setQuery('')}}>Reset filters</button>}</div>}</>
}
