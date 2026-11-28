'use client';
import { ObjectIcon, BrandIcon } from './object-icon';
import './brand-details.css';
import Link from '@/components/site/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
//import { ArrowUpRight, ArrowRight, Menu, X, Database, ChartNoAxesCombined, BrainCircuit, Layers3, FlaskConical, Globe2, MoveUpRight, Check } from 'lucide-react';
import { ArrowUpRight, ArrowRight, Menu, X, Check } from 'lucide-react';
import { process, services } from '@/lib/content';
export function Arrow({diagonal=false}:{diagonal?:boolean}) {return diagonal ? <ArrowUpRight size={18} aria-hidden="true"/> : <ArrowRight size={18} aria-hidden="true"/>}
export function Logo({light=false}:{light?:boolean}) {return <span className="logo-shell"><img className="d2a-logo" src={light?'/assets/d2a-logo-dark.svg':'/assets/d2a-logo.svg'} alt="D2A — Data to Actions" width="160" height="75"/></span>}
//export function Nav(){const pathname=usePathname();const [open,setOpen]=useState(false);const toggle=useRef<HTMLButtonElement>(null);//useEffect(()=>{setOpen(false)},[pathname]);useEffect(()=>{if(!open)return;const fn=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}};document.addEventListener('keydown',fn);return()=>document.removeEventListener('keydown',fn)},[open]);return <header className="site-header"><div className="nav-shell"><Link className="brand logo-link" href="/" aria-label="D2A home"><Logo light/></Link><nav className={open?'navigation open':'navigation'} id="main-nav" aria-label="Main navigation">{[['/services','Services'],['/projects','Projects'],['/about','About'],['/contact','Contact']].map(([href,title])=>{pathname.startsWith(href)||(href==='/projects'&&pathname.startsWith('/work'))?'page':undefined}>{title}</Link>)}<Link className="button small nav-cta" href="/contact" onClick={()=>setOpen(false)}>Let’s talk <Arrow diagonal/></Link></nav><button ref={toggle} className="menu-toggle" type="button" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="main-nav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></div></header>}

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const fn = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };

    document.addEventListener('keydown', fn);
    return () => document.removeEventListener('keydown', fn);
  }, [open]);

  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link
          className="brand logo-link"
          href="/"
          aria-label="D2A home"
          onClick={() => setOpen(false)}
        >
          <Logo light />
        </Link>

        <nav
          className={open ? 'navigation open' : 'navigation'}
          id="main-nav"
          aria-label="Main navigation"
        >
          {[
            ['/services', 'Services'],
            ['/projects', 'Projects'],
            ['/about', 'About'],
            ['/contact', 'Contact'],
          ].map(([href, title]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={
                pathname.startsWith(href) ||
                (href === '/projects' && pathname.startsWith('/work'))
                  ? 'page'
                  : undefined
              }
            >
              {title}
            </Link>
          ))}

          <Link
            className="button small nav-cta"
            href="/contact"
            onClick={() => setOpen(false)}
          >
            Let’s talk <Arrow diagonal />
          </Link>
        </nav>

        <button
          ref={toggle}
          className="menu-toggle"
          type="button"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

export function Reveal({children,className=''}:{children:React.ReactNode,className?:string}){const ref=useRef<HTMLDivElement>(null);useEffect(()=>{const el=ref.current;if(!el)return;const obs=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){el.classList.add('revealed');obs.disconnect()}},{threshold:.06});el.classList.add('reveal-ready');obs.observe(el);return()=>obs.disconnect()},[]);return <div ref={ref} className={`reveal ${className}`}>{children}</div>}
export function ServiceIcon({id,size=36}:{id:string;size?:number}) {return <ObjectIcon name={id==='science'?'science':id==='analytics'?'analytics':id==='engineering'?'engineering':'learning'} size={size}/>;}
export function Eyebrow({children,light=false}:{children:React.ReactNode,light?:boolean}){return <div className={`eyebrow ${light?'on-dark':''}`}><span/>{children}</div>}
export function CTA(){return <section className="cta-section"><div className="container cta-inner"><div><Eyebrow light>THE NEXT STEP</Eyebrow><h2>Good work starts with<br/>a good conversation.</h2><p>Tell us what you want to make possible.</p></div><Link className="button white" href="/contact">Discuss your project <Arrow diagonal/></Link></div><div className="cta-orbit" aria-hidden="true"/></section>}
export function Footer(){return <footer className="footer"><div className="container"><div className="footer-main">
 <div className="footer-brand"><Link className="logo-link" href="/" aria-label="D2A home"><Logo light/></Link><p>Data. Engineering. Intelligence.<br/>From a universe of information<br/>to a world of action.</p></div>
 <div className="footer-column"><h3 className="footer-label">EXPLORE D2A</h3><div className="footer-column-body"><Link href="/services">Services</Link><Link href="/projects">Portfolio</Link><Link href="/about">Why D2A</Link><Link href="/contact">Start a project</Link></div></div>
 <div className="footer-column footer-contact"><h3 className="footer-label">CONTACT US</h3><div className="footer-column-body"><div className="footer-address"><ObjectIcon name="location" size={25}/><div><strong>Corporate Headquarters</strong><p>Zhengzhou, Henan, China</p></div></div><a href="tel:+8616696037595"><ObjectIcon name="phone" size={25}/><span>+86 166 9603 7595</span></a><a href="mailto:info@d2a.pro"><ObjectIcon name="mail" size={25}/><span>info@d2a.pro</span></a></div></div>
 <div className="footer-column"><h3 className="footer-label">CONNECT WITH US</h3><div className="footer-column-body"><a href="https://www.linkedin.com/in/rais-muhammad-arslan-502b34264/" target="_blank" rel="noreferrer"><BrandIcon name="linkedin"/><span>LinkedIn</span><Arrow diagonal/></a><a href="https://github.com/raisarslan56" target="_blank" rel="noreferrer"><BrandIcon name="github"/><span>GitHub</span><Arrow diagonal/></a><a href="https://www.upwork.com/freelancers/~0184ec071e7fd867ca" target="_blank" rel="noreferrer"><BrandIcon name="upwork"/><span>Upwork</span><Arrow diagonal/></a></div></div>
 </div><div className="footer-bottom"><span>© {new Date().getFullYear()} D2A — Data to Actions</span><span className="private-label"><span/> Private prototype</span><Link href="/admin">Portfolio studio <Arrow diagonal/></Link></div></div></footer>}

export function Process({full=false}:{full?:boolean}){return <section className="section process-section" id="process"><div className="container"><Reveal className="section-heading"><div><Eyebrow>HOW WE WORK</Eyebrow><h2>Clear at every step.</h2></div><p>A shared goal. A considered approach.<br/>Something useful at the end.</p></Reveal><div className="process-grid">{process.map(([name,heading,desc],i)=><Reveal className="process-item" key={name}><div className="step-num"><span>0{i+1}</span><Arrow/></div><h3>{name}</h3><p className="process-sub">{heading}</p><p>{desc}</p></Reveal>)}</div>{full&&<p className="muted process-note">Engage through a defined project, focused technical support, or ongoing collaboration, subject to availability and an agreed scope.</p>}</div></section>}
export function ServiceGrid(){return <div className="service-grid">{services.map(s=><Link href={`/services#${s.id}`} className="service-card" key={s.id}><div className="service-card-top"><ServiceIcon id={s.icon}/><span>{s.number}</span></div><h3>{s.title}</h3><p>{s.short}</p><span className="text-link">Explore capability <Arrow diagonal/></span></Link>)}</div>}
export function Tick({children}:{children:React.ReactNode}){return <span className="tick"><Check size={16}/>{children}</span>}
