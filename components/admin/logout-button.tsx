'use client';
import { useState } from 'react';
import { LogOut } from 'lucide-react';
export default function LogoutButton() {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try { await fetch('/api/admin/logout', { method: 'POST' }); } finally { window.location.assign('/admin/login'); }
  }
  return <button type="button" className="admin-logout" onClick={logout} disabled={busy}><LogOut size={15} /> Sign out</button>;
}
