'use client';

import { useEffect, useState } from 'react';

type Theme = 'emerald' | 'cyan' | 'amber';
type Density = 'comfortable' | 'compact';
type Sky = 'day' | 'dusk' | 'night';
type Volume = 'calm' | 'busy';

function read<T extends string>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  return (localStorage.getItem(key) as T) || fallback;
}

export function TweaksPanel() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme>('emerald');
  const [density, setDensity] = useState<Density>('comfortable');
  const [sky, setSky] = useState<Sky>('dusk');
  const [volume, setVolume] = useState<Volume>('calm');

  useEffect(() => {
    setMounted(true);
    const t = read<Theme>('sgc.theme', 'emerald');
    const d = read<Density>('sgc.density', 'comfortable');
    const s = read<Sky>('sgc.sky', 'dusk');
    const v = read<Volume>('sgc.alertVolume', 'calm');
    setTheme(t);
    setDensity(d);
    setSky(s);
    setVolume(v);
    document.documentElement.dataset.theme = t;
    document.documentElement.dataset.density = d;
    document.documentElement.dataset.sky = s;
  }, []);

  function apply<T extends string>(key: string, value: T, attr?: string) {
    localStorage.setItem(key, value);
    if (attr) document.documentElement.dataset[attr] = value;
  }

  if (!mounted) return null;

  return (
    <>
      <button
        onClick={() => setOpen(o => !o)}
        className="btn"
        style={{ position: 'fixed', right: 22, top: 70, zIndex: 55, fontSize: 12, padding: '6px 12px' }}
        aria-label="Tweaks"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        Tweaks
      </button>
      {open && (
        <div
          className="card"
          style={{
            position: 'fixed', right: 22, top: 110, zIndex: 55, width: 280, padding: 16,
            display: 'flex', flexDirection: 'column', gap: 14,
          }}
        >
          <Row label="Theme">
            {(['emerald', 'cyan', 'amber'] as Theme[]).map(t => (
              <Pill key={t} active={theme === t} onClick={() => { setTheme(t); apply('sgc.theme', t, 'theme'); }}>{t}</Pill>
            ))}
          </Row>
          <Row label="Density">
            {(['comfortable', 'compact'] as Density[]).map(d => (
              <Pill key={d} active={density === d} onClick={() => { setDensity(d); apply('sgc.density', d, 'density'); }}>{d}</Pill>
            ))}
          </Row>
          <Row label="Sky">
            {(['day', 'dusk', 'night'] as Sky[]).map(s => (
              <Pill key={s} active={sky === s} onClick={() => { setSky(s); apply('sgc.sky', s, 'sky'); }}>{s}</Pill>
            ))}
          </Row>
          <Row label="Alert volume">
            {(['calm', 'busy'] as Volume[]).map(v => (
              <Pill key={v} active={volume === v} onClick={() => { setVolume(v); apply('sgc.alertVolume', v); }}>{v}</Pill>
            ))}
          </Row>
        </div>
      )}
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label" style={{ marginBottom: 6 }}>{label}</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{children}</div>
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '5px 10px', borderRadius: 8, fontSize: 11,
        background: active ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
        border: active ? '1px solid rgba(16,185,129,0.30)' : '1px solid var(--line)',
        color: active ? 'var(--primary-soft)' : 'var(--text-2)',
        textTransform: 'capitalize',
      }}
    >
      {children}
    </button>
  );
}
