'use client';
import { useState } from 'react';
import Link from '@/components/site/link';
import { ArrowUpRight, Check } from 'lucide-react';
import './audience.css';

// Change these local SVG paths to replace the icons. No extra npm package is needed.
const audiences=[{label:'AI startups',icon:'/assets/audience/startup.svg',title:'From your first signal to your next breakthrough.',text:'Build a useful foundation for the idea you believe in. We help you explore data, test models, and bring focused AI capabilities into your product.',points:['Validate a data or AI product idea','Build an evaluated first model','Connect knowledge, tools, and workflows'],tag:'BUILD WHAT COMES NEXT'},{label:'Business teams',icon:'/assets/audience/business.svg',title:'A clearer view. A better next decision.',text:'Connect the numbers behind your business. From repeatable reporting to dashboards, we help turn scattered information into a shared understanding.',points:['Define useful KPIs and reporting','Create readable analytics dashboards','Make data preparation repeatable'],tag:'MOVE WITH CLARITY'},{label:'Technical teams',icon:'/assets/audience/technical.svg',title:'Focused expertise, alongside your team.',text:'Move a technical challenge forward with hands-on support across data engineering, machine learning, and AI integration.',points:['Develop and improve data pipelines','Compare models and understand errors','Integrate AI into existing systems'],tag:'EXTEND YOUR CAPABILITIES'},{label:'Global collaborators',icon:'/assets/audience/global.svg',title:'Good collaboration travels well.',text:'Work with a remote data and AI partner who starts with context, agrees the scope, and keeps the work understandable.',points:['Clear requirements and delivery milestones','Documented decisions and handover','Collaboration across teams and time zones'],tag:'CONNECTED BY PURPOSE'}];

export default function Audience() {
  const [active, setActive] = useState(0);
  const audience = audiences[active];
  return (
    <section className="section audience-section" id="who-we-serve">
      <div className="container">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span /> WHO WE SERVE</div>
            <h2>Your ambition.<br />Our shared starting point.</h2>
          </div>
          <p>Different teams. Different challenges.<br />One practical technology partner.</p>
        </div>
        <div className="audience-tabs" role="tablist" aria-label="Who we serve">
          {audiences.map((item, index) => (
            <button
              role="tab" type="button" key={item.label}
              id={'audience-tab-' + index}
              aria-selected={active === index}
              aria-controls="audience-panel"
              tabIndex={active === index ? 0 : -1}
              className={active === index ? 'active' : ''}
              onClick={() => setActive(index)}
              onKeyDown={event => {
                let next: number;
                if (event.key === 'ArrowRight') next = (index + 1) % audiences.length;
                else if (event.key === 'ArrowLeft') next = (index + audiences.length - 1) % audiences.length;
                else if (event.key === 'Home') next = 0;
                else if (event.key === 'End') next = audiences.length - 1;
                else return;
                event.preventDefault();
                setActive(next);
                document.getElementById('audience-tab-' + next)?.focus();
              }}
            >
              <img className="audience-tab-icon" src={item.icon} alt="" width={36} height={36} loading="lazy" />
              {item.label}<ArrowUpRight size={15} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className="audience-panel" id="audience-panel" role="tabpanel" aria-labelledby={'audience-tab-' + active}>
          <div className="audience-symbol" aria-hidden="true">
            <img className="audience-object-icon" src={audience.icon} alt="" width={112} height={112} loading="lazy" />
            <span>{audience.tag}</span>
          </div>
          <div key={audience.label} className="audience-copy">
            <h3>{audience.title}</h3><p>{audience.text}</p>
            <ul>{audience.points.map(point => <li key={point}><Check size={15} aria-hidden="true" />{point}</li>)}</ul>
            <Link className="text-link" href="/contact">Find your starting point <ArrowUpRight size={17} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
