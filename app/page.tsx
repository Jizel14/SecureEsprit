'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MOCK } from '@/lib/mockData';
import { Sparkline } from '@/lib/charts';
import { TweaksPanel } from '@/components/TweaksPanel';

const ZCOL: Record<string, string> = {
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

function genSpark(n: number, lo: number, hi: number): number[] {
  const a: number[] = [];
  let v = (lo + hi) / 2;
  for (let i = 0; i < n; i++) {
    v += (Math.random() - 0.5) * (hi - lo) * 0.1;
    v = Math.max(lo, Math.min(hi, v));
    a.push(v);
  }
  return a;
}

export default function LandingPage() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [clock, setClock] = useState('--:--:--');
  const [bw, setBw] = useState('2.41');
  const [kw, setKw] = useState('412');
  const [emf, setEmf] = useState('38.2');
  const [spark1, setSpark1] = useState<number[]>([]);
  const [spark2, setSpark2] = useState<number[]>([]);
  const [spark3, setSpark3] = useState<number[]>([]);

  useEffect(() => {
    setSpark1(genSpark(40, 1.8, 2.8));
    setSpark2(genSpark(40, 300, 500));
    setSpark3(genSpark(40, 30, 55));

    const tickClock = () => {
      const d = new Date();
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      const s = String(d.getSeconds()).padStart(2, '0');
      setClock(`${h}:${m}:${s}`);
    };
    tickClock();
    const ckIv = setInterval(tickClock, 1000);

    const tickKpis = () => {
      setBw((2.0 + Math.random() * 0.8).toFixed(2));
      setKw(String(((380 + Math.random() * 80) | 0)));
      setEmf((32 + Math.random() * 15).toFixed(1));
    };
    const kpiIv = setInterval(tickKpis, 1200);

    return () => { clearInterval(ckIv); clearInterval(kpiIv); };
  }, []);

  // Animated isometric mini-campus on canvas
  useEffect(() => {
    const sceneEl = sceneRef.current;
    if (!sceneEl) return;

    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    sceneEl.appendChild(cv);
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const resize = () => { cv.width = sceneEl.clientWidth * 2; cv.height = sceneEl.clientHeight * 2; };
    resize();
    window.addEventListener('resize', resize);

    const dot = (x: number, y: number, r: number, c: string) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };

    const project = (x: number, z: number, originX: number, originY: number, scale: number) => {
      const cos30 = Math.cos(Math.PI / 6), sin30 = Math.sin(Math.PI / 6);
      return { px: originX + (x - z) * cos30 * scale, py: originY + (x + z) * sin30 * scale };
    };

    let t = 0;
    let rafId = 0;

    const frame = () => {
      t += 0.012;
      const w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.55;
      const scale = Math.min(w, h) / 140;

      // ground grid
      ctx.strokeStyle = 'rgba(148,163,184,0.10)';
      ctx.lineWidth = 1;
      for (let i = -50; i <= 50; i += 10) {
        const a = project(i, -50, cx, cy, scale), b = project(i, 50, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
        const c = project(-50, i, cx, cy, scale), d = project(50, i, cx, cy, scale);
        ctx.beginPath(); ctx.moveTo(c.px, c.py); ctx.lineTo(d.px, d.py); ctx.stroke();
      }

      // buildings
      const sorted = [...MOCK.BUILDINGS].sort((a, b) => (a.pos[0] + a.pos[1]) - (b.pos[0] + b.pos[1]));
      sorted.forEach((b, i) => {
        const [x, z] = b.pos;
        const fp = b.footprint, hgt = b.floors * 3;
        const corners = [
          project(x - fp[0] / 2, z - fp[1] / 2, cx, cy, scale),
          project(x + fp[0] / 2, z - fp[1] / 2, cx, cy, scale),
          project(x + fp[0] / 2, z + fp[1] / 2, cx, cy, scale),
          project(x - fp[0] / 2, z + fp[1] / 2, cx, cy, scale),
        ];
        const top = corners.map(c => ({ px: c.px, py: c.py - hgt * scale * 0.55 }));
        const c = ZCOL[b.zone];
        // sides
        ctx.fillStyle = shade(c, -45);
        ctx.beginPath(); ctx.moveTo(corners[1].px, corners[1].py); ctx.lineTo(corners[2].px, corners[2].py); ctx.lineTo(top[2].px, top[2].py); ctx.lineTo(top[1].px, top[1].py); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shade(c, -25);
        ctx.beginPath(); ctx.moveTo(corners[2].px, corners[2].py); ctx.lineTo(corners[3].px, corners[3].py); ctx.lineTo(top[3].px, top[3].py); ctx.lineTo(top[2].px, top[2].py); ctx.closePath(); ctx.fill();
        // top
        ctx.fillStyle = c;
        ctx.beginPath(); top.forEach((p, j) => j === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
        ctx.beginPath(); top.forEach((p, j) => j === 0 ? ctx.moveTo(p.px, p.py) : ctx.lineTo(p.px, p.py)); ctx.closePath(); ctx.stroke();

        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + i);
        const center = top.reduce((a, p) => ({ px: a.px + p.px / 4, py: a.py + p.py / 4 }), { px: 0, py: 0 });
        const sev = MOCK.buildingState[b.id].status;
        const sevC = sev === 'critical' ? '#ef4444' : sev === 'warning' ? '#fbbf24' : '#34d399';
        dot(center.px, center.py - 8, 3.5 + pulse * 1.5, sevC);
        ctx.globalAlpha = 0.4; dot(center.px, center.py - 8, 8 + pulse * 4, sevC); ctx.globalAlpha = 1;
      });

      // moving signals
      for (let k = 0; k < 5; k++) {
        const a = (t * 0.6 + k * 0.4) % 1;
        const x = -30 + a * 60, z = -30 + Math.sin(a * Math.PI * 2 + k) * 20;
        const p = project(x, z, cx, cy, scale);
        ctx.globalAlpha = 0.7; dot(p.px, p.py, 2.2, '#22d3ee'); ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(frame);
    };
    frame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      sceneEl.removeChild(cv);
    };
  }, []);

  return (
    <>
      <section className="hero" data-screen-label="Landing">
        <div className="hero-grid"></div>
        <div className="hero-glow"></div>

        <div style={{ position: 'absolute', top: 24, left: 32, display: 'flex', alignItems: 'center', gap: 10, zIndex: 2 }}>
          <span className="brand-mark"></span>
          <span className="brand-word">ESPRIT<span className="sep">·</span><span className="sub">Secure &amp; Green Campus</span></span>
        </div>
        <div style={{ position: 'absolute', top: 24, right: 32, display: 'flex', gap: 10, alignItems: 'center', zIndex: 2 }}>
          <span className="chip ok"><span className="dot"></span> Hackathon · May 2026</span>
          <Link href="/login" className="btn ghost" style={{ fontSize: 12 }}>Admin sign-in →</Link>
        </div>

        <div style={{ maxWidth: 1180, width: '92vw', display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: 64, alignItems: 'center', position: 'relative', zIndex: 2 }}>
          <div>
            <span className="h-tag">
              <span style={{ width: 6, height: 6, borderRadius: 99, background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }}></span>
              SMART CAMPUS · LIVE TELEMETRY
            </span>
            <h1 style={{ fontSize: 64, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.02, margin: '18px 0 18px 0' }}>
              Every block. Every device.<br />
              <span style={{ background: 'linear-gradient(90deg,var(--primary-soft),var(--accent-soft))', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>
                One pane of glass.
              </span>
            </h1>
            <p style={{ fontSize: 17, color: 'var(--text-2)', maxWidth: 540, lineHeight: 1.55 }}>
              A unified front office for ESPRIT University — orchestrating connectivity, security and energy across the academic, administrative, teaching, independent and mixed-use poles in real time.
            </p>

            <div className="row" style={{ marginTop: 28, gap: 12 }}>
              <Link className="btn primary" href="/campus" style={{ fontSize: 15, padding: '12px 22px' }}>
                Enter Campus
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
              </Link>
              <Link className="btn" href="/dashboard" style={{ fontSize: 14 }}>Open Dashboard</Link>
              <Link className="btn ghost" href="/security" style={{ fontSize: 14, color: 'var(--text-2)' }}>Security ops →</Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 18, marginTop: 36, maxWidth: 560, borderTop: '1px solid var(--line)', paddingTop: 22 }}>
              <div><div className="label">Buildings</div><div className="mono" style={{ fontSize: 22, fontWeight: 600 }}>12</div></div>
              <div><div className="label">IoT devices</div><div className="mono" style={{ fontSize: 22, fontWeight: 600 }}>347</div></div>
              <div><div className="label">VLANs</div><div className="mono" style={{ fontSize: 22, fontWeight: 600 }}>28</div></div>
              <div><div className="label">Uptime 24h</div><div className="mono" style={{ fontSize: 22, fontWeight: 600, color: 'var(--primary-soft)' }}>99.7%</div></div>
            </div>
          </div>

          <div style={{ position: 'relative', aspectRatio: '1.05/1', width: '100%' }}>
            <div className="card" style={{ position: 'absolute', inset: 0, padding: 18, display: 'flex', flexDirection: 'column' }}>
              <div className="row between" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="chip info"><span className="dot"></span> ws://campus · syncing</span>
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{clock}</span>
              </div>
              <div
                ref={sceneRef}
                style={{
                  flex: 1, position: 'relative', borderRadius: 10,
                  background: 'radial-gradient(420px 280px at 60% 30%,rgba(34,211,238,0.10),transparent 60%),radial-gradient(420px 280px at 30% 80%,rgba(16,185,129,0.10),transparent 60%)',
                  overflow: 'hidden', border: '1px solid var(--line)',
                }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10, marginTop: 12 }}>
                <KpiTile label="Connectivity" value={bw} unit="Gbps" data={spark1} stroke="var(--accent)" fill="var(--accent)" />
                <KpiTile label="Energy now" value={kw} unit="kW" data={spark2} stroke="var(--primary)" fill="var(--primary)" />
                <KpiTile label="EMF index" value={emf} unit="/100" data={spark3} stroke="#fbbf24" fill="#fbbf24" />
              </div>
            </div>
          </div>
        </div>

        <div style={{ position: 'absolute', bottom: 32, left: 32, right: 32, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 18, zIndex: 2 }}>
          <Pillar
            color="rgba(34,211,238,0.10)"
            border="rgba(34,211,238,0.25)"
            text="var(--accent)"
            title="Connectivity"
            sub="Wi-Fi coverage, bandwidth heatmaps and AP power adjustments — campus-wide."
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 9c5-5 15-5 20 0" /><path d="M5 13c4-3 10-3 14 0" /><path d="M8.5 17a4 4 0 0 1 7 0" /></svg>}
          />
          <Pillar
            color="rgba(239,68,68,0.10)"
            border="rgba(239,68,68,0.25)"
            text="#fda4af"
            title="Security"
            sub="Port-security, intrusion attempts, VPN status and ACL telemetry — correlated."
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3l8 3v6c0 4.5-3.5 8-8 9-4.5-1-8-4.5-8-9V6l8-3z" /></svg>}
          />
          <Pillar
            color="rgba(16,185,129,0.12)"
            border="rgba(16,185,129,0.25)"
            text="var(--primary-soft)"
            title="Green & Health"
            sub="Energy by source, EMF exposure, AI-driven optimizations across all blocks."
            icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M20 4c0 8-6 14-14 14" /><path d="M6 18c0-7 6-12 14-14" /></svg>}
          />
        </div>
      </section>
      <TweaksPanel />
    </>
  );
}

function KpiTile({ label, value, unit, data, stroke, fill }: {
  label: string; value: string; unit: string; data: number[]; stroke: string; fill: string;
}) {
  return (
    <div style={{ padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--line)' }}>
      <div className="label">{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <span className="mono" style={{ fontSize: 18, fontWeight: 600 }}>{value}</span>
        <span className="muted" style={{ fontSize: 11 }}>{unit}</span>
      </div>
      <div style={{ marginTop: 4 }}>
        {data.length > 0 && <Sparkline data={data} stroke={stroke} fill={fill} />}
      </div>
    </div>
  );
}

function Pillar({ color, border, text, title, sub, icon }: {
  color: string; border: string; text: string; title: string; sub: string; icon: React.ReactNode;
}) {
  return (
    <div className="card" style={{ padding: 18, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <span style={{
        width: 30, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center',
        background: color, border: `1px solid ${border}`, color: text,
      }}>
        {icon}
      </span>
      <div>
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{title}</div>
        <div className="muted" style={{ fontSize: 12 }}>{sub}</div>
      </div>
    </div>
  );
}
