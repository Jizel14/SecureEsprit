'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { MOCK, type Building } from '@/lib/mockData';

// Three.js needs to be client-only — no SSR
const Campus3D = dynamic(() => import('@/components/Campus3D').then(m => m.Campus3D), {
  ssr: false,
  loading: () => (
    <div style={{
      position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
      background: 'linear-gradient(180deg, #4c1d95, #f472b6)', borderRadius: 12,
    }}>
      <div className="mono" style={{ color: '#fff', opacity: 0.7 }}>Loading 3D campus…</div>
    </div>
  ),
});

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

const ZONE_LEGENDS = [
  { color: '#60a5fa', label: 'Academic — A, B, C, Scolarité' },
  { color: '#a78bfa', label: 'Administrative — E, DC' },
  { color: '#2dd4bf', label: 'Teaching — I, J, K' },
  { color: '#f59e0b', label: 'Independent — H, M, G, Stadium' },
  { color: '#fb7185', label: 'Mixed — D, Parking' },
];

type SkyMode = 'day' | 'dusk' | 'night';

export default function CampusPage() {
  const [sky, setSky] = useState<SkyMode>('dusk');
  const [activeZone, setActiveZone] = useState<string>('');
  const [hovered, setHovered] = useState<Building | null>(null);

  return (
    <AppShell active="campus" crumbs={[{ label: 'Campus 3D' }]}>
      <div style={{ position: 'relative', height: 'calc(100vh - 56px)', overflow: 'hidden' }}>
        {/* Three.js scene */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <Campus3D
            sky={sky}
            zoneFilter={activeZone || 'all'}
            onSelect={(b) => setHovered(b)}
          />
        </div>

        {/* Toolbar */}
        <div
          style={{
            position: 'absolute', top: 16, left: 16, display: 'flex', gap: 8, alignItems: 'center',
            padding: 8, background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)',
            borderRadius: 12, backdropFilter: 'blur(10px)', zIndex: 10,
          }}
        >
          <div style={{ display: 'inline-flex', gap: 2, padding: 2, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
            {(['day', 'dusk', 'night'] as SkyMode[]).map(s => (
              <button
                key={s}
                onClick={() => setSky(s)}
                style={{
                  padding: '5px 10px', fontSize: 11, borderRadius: 6,
                  color: sky === s ? 'var(--primary-soft)' : 'var(--text-2)',
                  background: sky === s ? 'rgba(16,185,129,0.15)' : 'transparent',
                  boxShadow: sky === s ? '0 0 0 1px rgba(16,185,129,0.30) inset' : 'none',
                  border: 'none', cursor: 'pointer',
                }}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveZone('')}
              style={{
                padding: '5px 10px', fontSize: 11, borderRadius: 6,
                color: !activeZone ? 'var(--primary-soft)' : 'var(--text-2)',
                background: !activeZone ? 'rgba(16,185,129,0.15)' : 'rgba(0,0,0,0.3)',
                border: 'none', cursor: 'pointer',
              }}
            >
              All
            </button>
            {Object.entries(ZONE_COLORS).map(([zone, color]) => (
              <button
                key={zone}
                onClick={() => setActiveZone(z => z === zone ? '' : zone)}
                style={{
                  padding: '5px 10px', fontSize: 11, borderRadius: 6,
                  color: activeZone === zone ? color : 'var(--text-2)',
                  background: activeZone === zone ? `${color}22` : 'rgba(0,0,0,0.3)',
                  border: `1px solid ${activeZone === zone ? color + '66' : 'transparent'}`,
                  cursor: 'pointer',
                }}
              >
                {MOCK.ZONES[zone]?.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div
          style={{
            position: 'absolute', left: 16, bottom: 16, padding: '10px 12px',
            background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12,
            backdropFilter: 'blur(10px)', fontSize: 11, minWidth: 240, zIndex: 10,
          }}
        >
          <div className="label" style={{ marginBottom: 6 }}>Zones</div>
          {ZONE_LEGENDS.map(({ color, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0', color: 'var(--text-2)' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: color, flexShrink: 0 }}></span>
              {label}
            </div>
          ))}
        </div>

        {/* Stage stats */}
        <div
          style={{
            position: 'absolute', right: 16, bottom: 16, display: 'flex', gap: 8,
            background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12,
            backdropFilter: 'blur(10px)', padding: '8px 12px', fontSize: 11, alignItems: 'center', zIndex: 10,
          }}
        >
          <span><span className="muted">Buildings</span> <span className="mono">{MOCK.BUILDINGS.length}</span></span>
          <span style={{ width: 1, height: 14, background: 'var(--line)' }}></span>
          <span><span className="muted">Active</span> <span className="mono" style={{ color: 'var(--primary-soft)' }}>{MOCK.DEVICES.length} IoT</span></span>
          <span style={{ width: 1, height: 14, background: 'var(--line)' }}></span>
          <span><span className="muted">Mode</span> <span className="mono">WebGL</span></span>
        </div>

        {/* Hover info hint */}
        <div
          style={{
            position: 'absolute', top: 16, right: 16, padding: '8px 12px',
            background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12,
            backdropFilter: 'blur(10px)', fontSize: 11, color: 'var(--text-2)', zIndex: 10,
          }}
        >
          <div className="mono" style={{ color: 'var(--text)' }}>↻ drag · scroll zoom · click to enter</div>
        </div>
      </div>
    </AppShell>
  );
}
