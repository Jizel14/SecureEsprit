'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import type { Building } from '@/lib/mockData';

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

function shade(hex: string, l: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const f = 1 + l / 100;
  const c = (n: number) => Math.max(0, Math.min(255, n * f)) | 0;
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

type SkyMode = 'day' | 'dusk' | 'night';

const SKY_BACKGROUNDS: Record<SkyMode, string> = {
  day: 'radial-gradient(800px 400px at 50% -10%, #1e3a8a 0%, transparent 70%), linear-gradient(180deg, rgba(14,165,233,0.18) 0%, rgba(2,6,23,0.6) 80%)',
  dusk: 'radial-gradient(900px 500px at 50% -10%, rgba(244,114,182,0.30) 0%, transparent 70%), radial-gradient(700px 400px at 30% -5%, rgba(76,29,149,0.45) 0%, transparent 70%), linear-gradient(180deg, transparent 0%, rgba(2,6,23,0.7) 100%)',
  night: 'radial-gradient(800px 400px at 50% -10%, #1e293b 0%, transparent 70%), linear-gradient(180deg, transparent 0%, rgba(2,6,23,0.9) 100%)',
};

const ZONE_LEGENDS = [
  { color: '#60a5fa', label: 'Academic Pole — A, B, C, Scolarité' },
  { color: '#a78bfa', label: 'Administrative — E' },
  { color: '#2dd4bf', label: 'Teaching — I, J, K' },
  { color: '#f59e0b', label: 'Independent — H, M, G' },
  { color: '#fb7185', label: 'Mixed — D' },
];

export default function CampusPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sky, setSky] = useState<SkyMode>('dusk');
  const [activeZone, setActiveZone] = useState<string>('');
  const [selectedBuilding, setSelectedBuilding] = useState<Building | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [fps, setFps] = useState(60);
  const selectedRef = useRef<Building | null>(null);
  const activeZoneRef = useRef('');
  const autoRotateRef = useRef(true);

  useEffect(() => { selectedRef.current = selectedBuilding; }, [selectedBuilding]);
  useEffect(() => { activeZoneRef.current = activeZone; }, [activeZone]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    };
    resize();
    window.addEventListener('resize', resize);

    const dot = (x: number, y: number, r: number, c: string) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };

    const project = (x: number, z: number, ox: number, oy: number, scale: number, rot: number) => {
      const cos30 = Math.cos(Math.PI / 6), sin30 = Math.sin(Math.PI / 6);
      const rx = x * Math.cos(rot) - z * Math.sin(rot);
      const rz = x * Math.sin(rot) + z * Math.cos(rot);
      return { px: ox + (rx - rz) * cos30 * scale, py: oy + (rx + rz) * sin30 * scale };
    };

    let t = 0;
    let rot = 0;
    let rafId = 0;
    let lastFpsTime = performance.now();
    let frameCount = 0;

    const frame = () => {
      t += 0.012;
      if (autoRotateRef.current) rot += 0.003;

      frameCount++;
      const now = performance.now();
      if (now - lastFpsTime > 1000) {
        setFps(Math.round(frameCount * 1000 / (now - lastFpsTime)));
        frameCount = 0;
        lastFpsTime = now;
      }

      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.52;
      const scale = Math.min(w, h) / 200;

      // ground grid
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      for (let i = -50; i <= 50; i += 10) {
        const a = project(i, -50, cx, cy, scale, rot), b = project(i, 50, cx, cy, scale, rot);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
        const c = project(-50, i, cx, cy, scale, rot), d = project(50, i, cx, cy, scale, rot);
        ctx.beginPath(); ctx.moveTo(c.px, c.py); ctx.lineTo(d.px, d.py); ctx.stroke();
      }

      // buildings sorted by depth
      const sorted = [...MOCK.BUILDINGS].sort((a, b) => {
        const ar = a.pos[0] * Math.sin(rot) + a.pos[1] * Math.cos(rot);
        const br = b.pos[0] * Math.sin(rot) + b.pos[1] * Math.cos(rot);
        return ar - br;
      });

      sorted.forEach((b, idx) => {
        const [x, z] = b.pos;
        const zoneActive = !activeZoneRef.current || activeZoneRef.current === b.zone;
        const isSelected = selectedRef.current?.id === b.id;
        const fp = b.footprint;
        const hgt = b.floors * 3;
        const c = ZONE_COLORS[b.zone];

        const corners = [
          project(x - fp[0] / 2, z - fp[1] / 2, cx, cy, scale, rot),
          project(x + fp[0] / 2, z - fp[1] / 2, cx, cy, scale, rot),
          project(x + fp[0] / 2, z + fp[1] / 2, cx, cy, scale, rot),
          project(x - fp[0] / 2, z + fp[1] / 2, cx, cy, scale, rot),
        ];
        const top = corners.map(p => ({ px: p.px, py: p.py - hgt * scale * 0.55 }));

        const alpha = zoneActive ? 1 : 0.25;
        ctx.globalAlpha = alpha;

        // sides
        ctx.fillStyle = shade(c, -45);
        ctx.beginPath(); ctx.moveTo(corners[1].px, corners[1].py); ctx.lineTo(corners[2].px, corners[2].py); ctx.lineTo(top[2].px, top[2].py); ctx.lineTo(top[1].px, top[1].py); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(c, -25);
        ctx.beginPath(); ctx.moveTo(corners[2].px, corners[2].py); ctx.lineTo(corners[3].px, corners[3].py); ctx.lineTo(top[3].px, top[3].py); ctx.lineTo(top[2].px, top[2].py); ctx.closePath(); ctx.fill();
        // top
        ctx.fillStyle = isSelected ? '#ffffff' : c;
        ctx.beginPath(); top.forEach((p, j) => j === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = isSelected ? 'rgba(16,185,129,0.8)' : 'rgba(255,255,255,0.18)';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.beginPath(); top.forEach((p, j) => j === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)); ctx.closePath(); ctx.stroke();
        ctx.lineWidth = 1;
        ctx.globalAlpha = 1;

        if (!zoneActive) return;

        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + idx);
        const center = top.reduce((a, p) => ({ px: a.px + p.px / 4, py: a.py + p.py / 4 }), { px: 0, py: 0 });
        const sev = MOCK.buildingState[b.id].status;
        const sevC = sev === 'critical' ? '#ef4444' : sev === 'warning' ? '#fbbf24' : '#34d399';
        dot(center.px, center.py - 8 * scale / 3, 3.5 + pulse * 1.5, sevC);
        ctx.globalAlpha = 0.4;
        dot(center.px, center.py - 8 * scale / 3, 8 + pulse * 4, sevC);
        ctx.globalAlpha = 1;
      });

      // moving signals
      for (let k = 0; k < 5; k++) {
        const a = (t * 0.6 + k * 0.4) % 1;
        const px = -30 + a * 60, pz = -30 + Math.sin(a * Math.PI * 2 + k) * 20;
        const p = project(px, pz, cx, cy, scale, rot);
        ctx.globalAlpha = 0.7;
        dot(p.px, p.py, 2.2, '#22d3ee');
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(frame);
    };
    frame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Click on canvas to pick a building
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const my = (e.clientY - rect.top) * (canvas.height / rect.height);
    const w = canvas.width, h = canvas.height;
    const cx = w * 0.5, cy = h * 0.52;
    const scale = Math.min(w, h) / 200;

    // simple hit test on building top-center
    let best: Building | null = null;
    let bestDist = Infinity;
    MOCK.BUILDINGS.forEach(b => {
      const cos30 = Math.cos(Math.PI / 6), sin30 = Math.sin(Math.PI / 6);
      const [x, z] = b.pos;
      const hgt = b.floors * 3;
      const px = cx + (x - z) * cos30 * scale;
      const py = cy + (x + z) * sin30 * scale - hgt * scale * 0.55;
      const dist = Math.hypot(mx - px, my - py);
      if (dist < bestDist && dist < 40) { best = b; bestDist = dist; }
    });
    if (best) {
      setSelectedBuilding(prev => prev?.id === (best as Building).id ? null : best);
    } else {
      setSelectedBuilding(null);
    }
  };

  const sel = selectedBuilding;
  const selState = sel ? MOCK.buildingState[sel.id] : null;

  return (
    <AppShell active="campus" crumbs={[{ label: 'Campus 3D' }]}>
      <div style={{ position: 'relative', height: 'calc(100vh - 56px)', overflow: 'hidden', display: 'grid', gridTemplateColumns: '1fr' }}>
        {/* Sky background */}
        <div style={{ position: 'absolute', inset: 0, background: SKY_BACKGROUNDS[sky], pointerEvents: 'none', zIndex: 0, transition: 'background 0.4s' }} />

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          style={{ display: 'block', width: '100%', height: '100%', cursor: 'pointer', position: 'relative', zIndex: 1 }}
          onClick={handleCanvasClick}
        />

        {/* Toolbar */}
        <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', gap: 8, alignItems: 'center', padding: 8, background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12, backdropFilter: 'blur(10px)', zIndex: 10 }}>
          {/* Sky toggle */}
          <div style={{ display: 'inline-flex', gap: 2, padding: 2, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
            {(['day', 'dusk', 'night'] as SkyMode[]).map(s => (
              <button key={s} onClick={() => setSky(s)} style={{ padding: '5px 10px', fontSize: 11, borderRadius: 6, color: sky === s ? 'var(--primary-soft)' : 'var(--text-2)', background: sky === s ? 'rgba(16,185,129,0.15)' : 'transparent', boxShadow: sky === s ? '0 0 0 1px rgba(16,185,129,0.30) inset' : 'none', border: 'none', cursor: 'pointer' }}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          {/* Auto-rotate */}
          <div style={{ display: 'inline-flex', gap: 2, padding: 2, background: 'rgba(0,0,0,0.3)', borderRadius: 8 }}>
            <button onClick={() => setAutoRotate(r => !r)} style={{ padding: '5px 10px', fontSize: 11, borderRadius: 6, color: autoRotate ? 'var(--primary-soft)' : 'var(--text-2)', background: autoRotate ? 'rgba(16,185,129,0.15)' : 'transparent', boxShadow: autoRotate ? '0 0 0 1px rgba(16,185,129,0.30) inset' : 'none', border: 'none', cursor: 'pointer' }}>
              Auto-rotate
            </button>
          </div>
          {/* Zone filter */}
          <div style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
            <button onClick={() => setActiveZone('')} style={{ padding: '5px 10px', fontSize: 11, borderRadius: 6, color: !activeZone ? 'var(--primary-soft)' : 'var(--text-2)', background: !activeZone ? 'rgba(16,185,129,0.15)' : 'rgba(0,0,0,0.3)', border: 'none', cursor: 'pointer' }}>All</button>
            {Object.entries(ZONE_COLORS).map(([zone, color]) => (
              <button key={zone} onClick={() => setActiveZone(z => z === zone ? '' : zone)} style={{ padding: '5px 10px', fontSize: 11, borderRadius: 6, color: activeZone === zone ? color : 'var(--text-2)', background: activeZone === zone ? `${color}22` : 'rgba(0,0,0,0.3)', border: `1px solid ${activeZone === zone ? color + '66' : 'transparent'}`, cursor: 'pointer' }}>
                {MOCK.ZONES[zone]?.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Selected building info card */}
        {sel && selState && (
          <div style={{ position: 'absolute', top: 16, right: 16, width: 300, padding: 14, background: 'rgba(15,23,42,0.85)', border: '1px solid var(--line)', borderRadius: 12, backdropFilter: 'blur(10px)', boxShadow: '0 16px 32px rgba(0,0,0,0.4)', zIndex: 10 }}>
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
              {sel.name}
              <span className={`chip ${selState.status === 'ok' ? 'ok' : selState.status === 'warning' ? 'warn' : 'crit'}`}>
                <span className="dot"></span>{selState.status}
              </span>
            </div>
            <div className="muted" style={{ fontSize: 11, marginBottom: 8 }}>{MOCK.ZONES[sel.zone]?.name}</div>
            {[
              ['Floors', sel.floors],
              ['IoT Devices', selState.devices],
              ['Active Alerts', selState.alerts],
              ['EMF Index', selState.emf],
              ['Energy', selState.kWh + ' kWh'],
              ['Occupancy', Math.round(selState.occ * 100) + '%'],
            ].map(([label, val]) => (
              <div key={label as string} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid var(--line)', fontSize: 12 }}>
                <span>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{String(val)}</span>
              </div>
            ))}
            <Link href={`/building?id=${sel.id}`} className="btn primary" style={{ width: '100%', justifyContent: 'center', marginTop: 12, fontSize: 12, display: 'flex' }}>
              Enter building →
            </Link>
          </div>
        )}

        {/* Legend */}
        <div style={{ position: 'absolute', left: 16, bottom: 16, padding: '10px 12px', background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12, backdropFilter: 'blur(10px)', fontSize: 11, minWidth: 200, zIndex: 10 }}>
          <div className="label" style={{ marginBottom: 6 }}>Zones</div>
          {ZONE_LEGENDS.map(({ color, label }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0', color: 'var(--text-2)' }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: color, flexShrink: 0 }}></span>
              {label}
            </div>
          ))}
        </div>

        {/* Stage stats */}
        <div style={{ position: 'absolute', right: 16, bottom: 16, display: 'flex', gap: 8, background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12, backdropFilter: 'blur(10px)', padding: '8px 12px', fontSize: 11, alignItems: 'center', zIndex: 10 }}>
          <span><span className="muted">Buildings</span> <span className="mono">12</span></span>
          <span style={{ width: 1, height: 14, background: 'var(--line)' }}></span>
          <span><span className="muted">Active</span> <span className="mono" style={{ color: 'var(--primary-soft)' }}>347 IoT</span></span>
          <span style={{ width: 1, height: 14, background: 'var(--line)' }}></span>
          <span><span className="muted">Mode</span> <span className="mono">2.5D Iso</span></span>
          <span style={{ width: 1, height: 14, background: 'var(--line)' }}></span>
          <span className="mono" style={{ color: 'var(--text-3)' }}>{fps} fps</span>
        </div>

        {/* Building list sidebar */}
        <div style={{ position: 'absolute', top: 80, left: 16, display: 'flex', flexDirection: 'column', gap: 4, zIndex: 10, maxHeight: 'calc(100% - 200px)', overflowY: 'auto' }}>
          {MOCK.BUILDINGS.map(b => {
            const state = MOCK.buildingState[b.id];
            const isActive = selectedBuilding?.id === b.id;
            const zoneVisible = !activeZone || activeZone === b.zone;
            return (
              <button
                key={b.id}
                onClick={() => setSelectedBuilding(prev => prev?.id === b.id ? null : b)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px',
                  background: isActive ? 'rgba(16,185,129,0.15)' : 'rgba(15,23,42,0.7)',
                  border: `1px solid ${isActive ? 'rgba(16,185,129,0.4)' : 'var(--line)'}`,
                  borderRadius: 8, backdropFilter: 'blur(10px)', cursor: 'pointer',
                  fontSize: 11, color: zoneVisible ? 'var(--text)' : 'var(--text-3)',
                  transition: 'all .15s',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: state.status === 'ok' ? '#34d399' : state.status === 'warning' ? '#fbbf24' : '#ef4444' }}></span>
                <span style={{ fontWeight: 600 }}>{b.id}</span>
                <span style={{ color: 'var(--text-3)' }}>{b.name}</span>
                <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', color: ZONE_COLORS[b.zone], fontSize: 10 }}>{b.floors}F</span>
              </button>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
