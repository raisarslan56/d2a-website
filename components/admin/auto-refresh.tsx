'use client';
import { useEffect, useState } from 'react';
/** Reloads server-rendered admin data on an interval while the tab is visible. */
export default function AutoRefresh({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible' || document.querySelector('details[open]')) return;
      setLeft(v => { if (v <= 1) { window.location.reload(); return seconds; } return v - 1; });
    }, 1000);
    return () => clearInterval(timer);
  }, [seconds]);
  return <span className="dash-live"><span />Live · refreshes in {left}s</span>;
}
