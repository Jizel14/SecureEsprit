'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ToastStack, type Toast } from './ToastStack';
import { TweaksPanel } from './TweaksPanel';
import { MOCK } from '@/lib/mockData';

const ICON = {
  home: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /></svg>
  ),
  campus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 20h18" /><path d="M5 20V9l4-3 4 3v11" /><path d="M13 20v-6h6v6" /><path d="M19 14V8l-3-2" /></svg>
  ),
  dash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 13l4-4 4 4 4-6 6 6" /><path d="M3 19h18" /></svg>
  ),
  devices: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="6" width="14" height="10" rx="2" /><path d="M17 9h4v9h-4" /><path d="M7 20h10" /></svg>
  ),
  sec: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6l8-3z" /></svg>
  ),
  green: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 4c0 8-6 14-14 14" /><path d="M6 18c0-7 6-12 14-14" /><path d="M6 18l-2 2" /></svg>
  ),
  login: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M14 5h5v14h-5" /><path d="M10 8l4 4-4 4" /><path d="M14 12H4" /></svg>
  ),
};

const NAV: { id: string; href: string; icon: keyof typeof ICON; label: string; tail?: boolean }[] = [
  { id: 'landing', href: '/', icon: 'home', label: 'Home' },
  { id: 'campus', href: '/campus', icon: 'campus', label: 'Campus 3D' },
  { id: 'dash', href: '/dashboard', icon: 'dash', label: 'Dashboard' },
  { id: 'devices', href: '/devices', icon: 'devices', label: 'Devices' },
  { id: 'sec', href: '/security', icon: 'sec', label: 'Security' },
  { id: 'green', href: '/green', icon: 'green', label: 'Green & EMF' },
  { id: 'login', href: '/login', icon: 'login', label: 'Login', tail: true },
];

export interface AppShellProps {
  active?: string;
  crumbs?: { label: string; href?: string }[];
  children: React.ReactNode;
}

export function AppShell({ active = '', crumbs = [], children }: AppShellProps) {
  const [clock, setClock] = useState('--:--:--');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [bellCount, setBellCount] = useState(3);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      const s = String(d.getSeconds()).padStart(2, '0');
      setClock(`${h}:${m}:${s}`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const vol = (typeof window !== 'undefined' && localStorage.getItem('sgc.alertVolume')) || 'calm';
    const interval = vol === 'busy' ? 3500 : 9000;

    const types = ['Port Violation', 'VPN Failure', 'Suspicious DHCP', 'Rogue AP', 'Failed Login', 'ACL Drop'];
    const sevs: ('warning' | 'info' | 'critical' | 'ok')[] = ['warning', 'warning', 'info', 'critical', 'info', 'ok'];

    const tick = () => {
      const i = Math.floor(Math.random() * types.length);
      const b = MOCK.BUILDINGS[Math.floor(Math.random() * MOCK.BUILDINGS.length)];
      const sev = sevs[i];
      const evt = {
        id: 'EV-' + Math.floor(Math.random() * 9999),
        ts: Date.now(),
        severity: sev,
        zone: b.zone,
        building: b.id,
        type: types[i],
        message: `${types[i]} on ${b.id} · VLAN ${100 + (b.id.charCodeAt(0) % 50)}`,
      };
      MOCK.SECURITY_EVENTS.unshift(evt);
      if (sev === 'critical' || sev === 'warning') setBellCount(c => Math.min(99, c + 1));
      if (Math.random() < 0.5) {
        const id = `t-${Date.now()}-${Math.random()}`;
        setToasts(prev => [...prev, {
          id,
          severity: sev,
          title: types[i],
          message: evt.message,
          meta: new Date(evt.ts).toLocaleTimeString() + '  ·  ' + evt.id,
        }]);
        setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 5500);
      }
    };
    const iv = setInterval(tick, interval);
    return () => clearInterval(iv);
  }, []);

  return (
    <>
      <div className="shell">
        <header className="topbar">
          <Link className="brand" href="/" aria-label="Home">
            <span className="brand-mark"></span>
            <span className="brand-word">ESPRIT<span className="sep">·</span><span className="sub">Secure &amp; Green Campus</span></span>
          </Link>
          <nav className="crumbs">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <span key={i} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                  {i > 0 && <span className="sep">/</span>}
                  {last ? <span className="now">{c.label}</span> : <Link href={c.href || '#'}>{c.label}</Link>}
                </span>
              );
            })}
          </nav>
          <div className="spacer"></div>
          <span className="clock-pill mono">{clock}</span>
          <span className="conn-pill"><span className="conn-dot" /><span>live · ws://campus</span></span>
          <Link href="/security" className="pulse-pill" title="Active alerts" style={{ textDecoration: 'none' }}>
            <span className="pulse-dot" /><span>{bellCount}</span>
          </Link>
        </header>
        <aside className="rail">
          {NAV.map(n => (
            <span key={n.id} style={{ display: 'contents' }}>
              {n.tail && <span className="gap" />}
              <Link
                href={n.href}
                className={'nav-btn' + (n.id === active ? ' active' : '')}
              >
                {ICON[n.icon]}
                <span className="tip">{n.label}</span>
              </Link>
            </span>
          ))}
        </aside>
        <main className="main">{children}</main>
      </div>
      <TweaksPanel />
      <ToastStack toasts={toasts} />
    </>
  );
}
