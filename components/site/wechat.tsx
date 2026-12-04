'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, MessageCircle, X, ArrowUpRight } from 'lucide-react';
import { company } from '@/lib/company';
import './wechat.css';

const OPEN_EVENT = 'd2a:open-wechat';
export function openWeChat() { window.dispatchEvent(new Event(OPEN_EVENT)); }

const POSITION_KEY = 'd2a-wechat-position';
type FabPosition = { fx: number; fy: number }; // button centre as a fraction of the window, so it survives resizing
const readPosition = (): FabPosition | null => {
  try { const v = JSON.parse(localStorage.getItem(POSITION_KEY) || 'null'); return v && typeof v.fx === 'number' && typeof v.fy === 'number' ? v : null; } catch { return null; }
};

/** Floating WeChat button: click to open the dialog, or drag it anywhere. The spot is remembered on this device. */
function WeChatFab({ onHome }: { onHome: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<FabPosition | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; startX: number; startY: number; dx: number; dy: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [, forceLayout] = useState(0);

  useEffect(() => {
    setPos(readPosition());
    const onResize = () => forceLayout(n => n + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Convert the stored fraction into on-screen coordinates, kept fully inside the window.
  const place = (p: FabPosition) => {
    const el = button.current, w = el?.offsetWidth || 130, h = el?.offsetHeight || 50, m = 8;
    const left = Math.min(Math.max(p.fx * window.innerWidth - w / 2, m), window.innerWidth - w - m);
    const top = Math.min(Math.max(p.fy * window.innerHeight - h / 2, m), window.innerHeight - h - m);
    return { left, top, right: 'auto', bottom: 'auto' } as const;
  };

  function onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { id: e.pointerId, startX: e.clientX, startY: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    // Keep receiving moves even when a fast drag leaves the button.
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  }
  function onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current; if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return; // small wobble is still a click
      d.moved = true; setDragging(true);
    }
    const el = e.currentTarget, w = el.offsetWidth, h = el.offsetHeight;
    setPos({ fx: (e.clientX - d.dx + w / 2) / window.innerWidth, fy: (e.clientY - d.dy + h / 2) / window.innerHeight });
  }
  function onPointerUp(e: React.PointerEvent<HTMLButtonElement>) {
    const d = drag.current; drag.current = null;
    if (!d || !d.moved) return;
    suppressClick.current = true; setDragging(false);
    const el = e.currentTarget, w = el.offsetWidth, h = el.offsetHeight;
    // Store the clamped position so the button can never be lost off-screen.
    const left = Math.min(Math.max(e.clientX - d.dx, 8), window.innerWidth - w - 8), top = Math.min(Math.max(e.clientY - d.dy, 8), window.innerHeight - h - 8);
    const next = { fx: (left + w / 2) / window.innerWidth, fy: (top + h / 2) / window.innerHeight };
    setPos(next);
    try { localStorage.setItem(POSITION_KEY, JSON.stringify(next)); } catch { /* private mode: position lasts until reload */ }
  }
  function onClick() {
    if (suppressClick.current) { suppressClick.current = false; return; }
    openWeChat();
  }
  function onDoubleClick() {
    // Double-click puts the button back in its default corner.
    setPos(null); try { localStorage.removeItem(POSITION_KEY); } catch { /* ignore */ }
  }

  return <button ref={button} type="button"
    className={'wechat-fab' + (onHome && !pos ? ' on-home' : '') + (pos ? ' moved' : '') + (dragging ? ' dragging' : '')}
    style={pos ? place(pos) : undefined}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { drag.current = null; setDragging(false); }}
    onClick={onClick} onDoubleClick={onDoubleClick}
    aria-label="Chat with D2A on WeChat" title="Click to chat on WeChat · drag to move · double-click to reset">
    <MessageCircle size={24} aria-hidden="true" /><span>WeChat</span>
  </button>;
}

/** One dialog for the whole page; every WeChat button opens it. Rendered once in the root layout. */
export function WeChatDialogHost() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onOpen = () => { returnFocus.current = document.activeElement as HTMLElement; setCopied(false); setOpen(true); };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);
  useEffect(() => {
    if (!open) return;
    dialog.current?.querySelector<HTMLElement>('button')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  function close() { setOpen(false); returnFocus.current?.focus?.(); }
  async function copy() {
    try { await navigator.clipboard.writeText(company.wechat); }
    catch {
      const input = document.createElement('input'); input.value = company.wechat; document.body.appendChild(input);
      input.select(); document.execCommand('copy'); input.remove();
    }
    setCopied(true);
  }

  const hideFloating = pathname?.startsWith('/admin');
  return <>
    {!hideFloating && <WeChatFab onHome={pathname === '/'} />}
    {open && <div className="wechat-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialog} className="wechat-dialog" role="dialog" aria-modal="true" aria-labelledby="wechat-title">
        <button type="button" className="wechat-close" onClick={close} aria-label="Close"><X size={18} /></button>
        <div className="wechat-badge"><MessageCircle size={26} aria-hidden="true" /></div>
        <span className="eyebrow">CHAT WITH D2A</span>
        <h2 id="wechat-title">Reach us on WeChat</h2>
        <p>Add us using our WeChat phone number. We usually reply within one working day (China Standard Time).</p>
        <div className="wechat-number">
          <div><small>WECHAT / PHONE</small><strong>{company.wechatDisplay}</strong></div>
          <button type="button" className="button small" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy number'}</button>
        </div>
        <ol className="wechat-steps">
          <li>Open WeChat and tap <b>+</b> → <b>Add Contacts</b>.</li>
          <li>Paste or type the number above and search.</li>
          <li>Send a friend request mentioning “D2A website”.</li>
        </ol>
        <div className="wechat-actions">
          <a className="button" href="weixin://">Open WeChat <ArrowUpRight size={16} /></a>
          <a className="text-link" href={'tel:' + company.phone}>Or call {company.phoneDisplay}</a>
        </div>
      </div>
    </div>}
  </>;
}

/** Contact-page row, styled like the other direct contact options. */
export function WeChatContactRow() {
  return <div className="contact-direct wechat-contact">
    <span className="wechat-contact-icon"><MessageCircle size={20} aria-hidden="true" /></span>
    <div><span>CHAT ON WECHAT</span><button type="button" className="wechat-inline" onClick={openWeChat}>{company.wechatDisplay} <ArrowUpRight size={16} /></button></div>
  </div>;
}

/** Footer link, styled like the other social links. */
export function WeChatFooterLink() {
  return <button type="button" className="wechat-footer-link" onClick={openWeChat}>
    <span className="brand-icon wechat-footer-icon"><MessageCircle size={16} aria-hidden="true" /></span><span>WeChat</span><ArrowUpRight size={18} aria-hidden="true" />
  </button>;
}
