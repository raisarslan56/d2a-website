'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, MessageCircle, X, ArrowUpRight } from 'lucide-react';
import { company } from '@/lib/company';
import './wechat.css';

const OPEN_EVENT = 'd2a:open-wechat';
export function openWeChat() { window.dispatchEvent(new Event(OPEN_EVENT)); }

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
    {!hideFloating && <button type="button" className={'wechat-fab' + (pathname === '/' ? ' on-home' : '')} onClick={openWeChat} aria-label="Chat with D2A on WeChat">
      <MessageCircle size={24} aria-hidden="true" /><span>WeChat</span>
    </button>}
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
