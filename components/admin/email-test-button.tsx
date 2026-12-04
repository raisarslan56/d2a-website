'use client';
import { useState } from 'react';
import { LoaderCircle, Send } from 'lucide-react';
export default function EmailTestButton() {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle');
  const [message, setMessage] = useState('');
  async function send() {
    setState('busy'); setMessage('');
    try {
      const r = await fetch('/api/admin/email-test', { method: 'POST' });
      const j = await r.json() as { ok?: boolean; error?: string };
      if (!r.ok) throw new Error(j.error || 'Could not send the test email.');
      setState('ok'); setMessage('Test email sent. Check the info@d2a.pro inbox.');
    } catch (err) { setState('error'); setMessage(err instanceof Error ? err.message : 'Could not send the test email.'); }
  }
  return <div className="admin-email-test">
    <button type="button" className="button small outline" onClick={send} disabled={state === 'busy'}>{state === 'busy' ? <LoaderCircle size={15} className="spin" /> : <Send size={15} />} Send test email</button>
    {message && <small className={state === 'error' ? 'form-error' : 'admin-email-ok'} role="status">{message}</small>}
  </div>;
}
