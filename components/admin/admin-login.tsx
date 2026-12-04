'use client';
import { useState } from 'react';
import { Eye, EyeOff, LoaderCircle, LockKeyhole, LogIn } from 'lucide-react';
import '@/components/admin/admin.css';

function safeNext() {
  const next = new URLSearchParams(window.location.search).get('next') || '/admin';
  return next.startsWith('/admin') && !next.startsWith('//') && !next.startsWith('/admin/login') ? next : '/admin';
}

export default function AdminLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier, password }) });
      const data = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error || 'Sign-in failed.');
      window.location.assign(safeNext());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setBusy(false);
    }
  }

  return <section className="admin-login-section">
    <div className="admin-login-orbit" aria-hidden="true" />
    <div className="container admin-login-grid">
      <div className="admin-login-copy">
        <span className="eyebrow on-dark"><span />D2A / ADMINISTRATION</span>
        <h1>Welcome back<span>.</span></h1>
        <p>Sign in to manage projects, upload deliverables, follow inquiries and see your portfolio at a glance.</p>
      </div>
      <form className="admin-login-card" onSubmit={submit} noValidate>
        <div className="admin-login-icon"><LockKeyhole size={22} /></div>
        <h2>Administrator sign-in</h2>
        <p className="admin-login-sub">Use your admin email or username.</p>
        <label>Email or username
          <input name="username" autoComplete="username" required value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="info@d2a.pro or admin" autoFocus />
        </label>
        <label>Password
          <span className="admin-password-field">
            <input name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={busy || !identifier || !password}>{busy ? <LoaderCircle size={16} className="spin" /> : <LogIn size={16} />} {busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="admin-login-note">Sessions last 7 days on this device. Too many failed attempts pause sign-in for 15 minutes.</p>
      </form>
    </div>
  </section>;
}
