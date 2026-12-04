'use client';
import { useEffect, useRef, useState } from 'react';
import { FileArchive, FileText } from 'lucide-react';
import type { PortfolioProject } from '@/lib/portfolio-schema';
import { assetUrl } from '@/lib/upload-types';

// Dashboards are rendered at desktop size, then scaled down to fit the card, like a screenshot.
const FRAME_WIDTH = 1280;

export default function PortfolioThumb({ project }: { project: PortfolioProject }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  const primary = project.assets.find(a => a.id === project.primaryAssetId);
  const cover = project.assets.find(a => a.id === project.coverAssetId && a.kind === 'image') || (primary?.kind === 'image' ? primary : undefined);

  useEffect(() => {
    const el = box.current; if (!el) return;
    const update = () => setScale(el.clientWidth / FRAME_WIDTH);
    update();
    const observer = new ResizeObserver(update); observer.observe(el);
    return () => observer.disconnect();
  }, []);

  let content: React.ReactNode;
  if (cover) content = <img src={assetUrl(cover.id)} alt={'Preview of ' + project.title} loading="lazy" />;
  else if (primary?.kind === 'html') content = <iframe src={assetUrl(primary.id)} title={project.title + ' preview'} sandbox="allow-scripts" tabIndex={-1} aria-hidden="true"
    style={{ width: FRAME_WIDTH, height: FRAME_WIDTH * 0.625, transform: `scale(${scale})` }} />;
  // Phones cannot draw PDFs inside a page, so PDFs get a document-style card (add a screenshot image to show a picture instead).
  else if (primary?.kind === 'pdf') content = <div className="pf-file pf-doc"><span className="pf-doc-page"><FileText size={30} /><b>PDF</b></span><strong>{project.title}</strong><span>{primary.filename}</span></div>;
  else {
    const ext = primary?.filename.includes('.') ? primary.filename.split('.').pop()!.toUpperCase() : 'FILE';
    content = <div className="pf-file">{primary?.kind === 'download' ? <FileArchive size={38} /> : <FileText size={38} />}<strong>.{ext}</strong><span>{primary?.filename || 'Project files'}</span></div>;
  }
  return <div ref={box} className="pf-thumb">{content}<span className="pf-shield" aria-hidden="true" /></div>;
}
