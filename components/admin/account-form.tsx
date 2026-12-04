'use client';
import { useState } from 'react';
import { CheckCircle2, KeyRound, LoaderCircle } from 'lucide-react';
export default function AccountForm() {
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setDone(false);
    if (next !== confirm) { setError('The new passwords do not match.'); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current, next }) });
      const j = await r.json() as { ok?: boolean; error?: string };
      if (!r.ok) throw new Error(j.error || 'Could not change the password.');
      setDone(true); setCurrent(''); setNext(''); setConfirm('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not change the password.'); }
    finally { setBusy(false); }
  }
  return <form className="dash-card admin-account-form" onSubmit={submit}>
    <div className="dash-card-head"><div><h3><KeyRound size={17} /> Change password</h3><p>At least 12 characters with upper-case and lower-case letters and a number. Other devices are signed out.</p></div></div>
    <label>Current password<input type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></label>
    <label>New password<input type="password" autoComplete="new-password" required minLength={12} value={next} onChange={e => setNext(e.target.value)} /></label>
    <label>Confirm new password<input type="password" autoComplete="new-password" required minLength={12} value={confirm} onChange={e => setConfirm(e.target.value)} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    {done && <p className="admin-notice" role="status"><CheckCircle2 size={18} /> Password updated.</p>}
    <button className="button" type="submit" disabled={busy}>{busy && <LoaderCircle size={15} className="spin" />} Update password</button>
  </form>;
}
