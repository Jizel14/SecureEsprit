'use client';

import { useEffect, useRef, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import { StackedArea, Hbar, colorScale } from '@/lib/charts';

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

const DONUT_PARTS = [
  { name: 'HVAC', value: 1380, color: '#22d3ee' },
  { name: 'Lighting', value: 720, color: '#10b981' },
  { name: 'IT & Lab', value: 720, color: '#a78bfa' },
  { name: 'Other', value: 364, color: '#f59e0b' },
];
const DONUT_TOTAL = DONUT_PARTS.reduce((s, p) => s + p.value, 0);

function DonutChart() {
  const cx = 80, cy = 80, r = 58, sw = 18;
  let a0 = -Math.PI / 2;

  const arcs = DONUT_PARTS.map(p => {
    const ang = (p.value / DONUT_TOTAL) * Math.PI * 2;
    const a1 = a0 + ang;
    const large = ang > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const arc = { path: `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`, color: p.color };
    a0 = a1 + 0.04;
    return arc;
  });

  return (
    <svg width="160" height="160" viewBox="0 0 160 160">
      {arcs.map((arc, i) => (
        <path key={i} d={arc.path} stroke={arc.color} strokeWidth={sw} fill="none" strokeLinecap="round" />
      ))}
      <text x={cx} y={cy - 2} textAnchor="middle" fill="#e2e8f0" fontSize={22} fontFamily="JetBrains Mono" fontWeight={600}>
        {DONUT_TOTAL.toLocaleString()}
      </text>
      <text x={cx} y={cy + 18} textAnchor="middle" fill="#94a3b8" fontSize={11}>
        kWh today
      </text>
    </svg>
  );
}

function EmfMap() {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function paint() {
      if (!map) return;
      map.innerHTML = '';
      const xs = MOCK.BUILDINGS.map(b => b.pos[0]);
      const ys = MOCK.BUILDINGS.map(b => b.pos[1]);
      const minX = Math.min(...xs) - 12;
      const maxX = Math.max(...xs) + 12;
      const minY = Math.min(...ys) - 12;
      const maxY = Math.max(...ys) + 12;
      const W = map.clientWidth || 400;
      const H = map.clientHeight || 340;
      const sx = W / (maxX - minX);
      const sy = H / (maxY - minY);

      MOCK.BUILDINGS.forEach(b => {
        const v = MOCK.buildingState[b.id].emf;
        const t = v / 100;
        const fp = b.footprint;
        const px = (b.pos[0] - minX) * sx - (fp[0] / 2) * sx;
        const py = (b.pos[1] - minY) * sy - (fp[1] / 2) * sy;
        const w = fp[0] * sx;
        const h = fp[1] * sy;

        const el = document.createElement('div');
        el.style.cssText = `position:absolute;border-radius:6px;display:grid;place-items:center;font-family:var(--font-mono);font-size:10px;color:rgba(255,255,255,0.85);border:1px solid rgba(255,255,255,0.1);cursor:pointer;`;
        el.style.left = px + 'px';
        el.style.top = py + 'px';
        el.style.width = w + 'px';
        el.style.height = h + 'px';
        el.style.background = colorScale(t).replace(/[0-9.]+\)/, '0.55)');
        el.innerHTML = `<div>${b.id}<div style="color:rgba(255,255,255,0.6);font-size:9px">${v}</div></div>`;
        el.title = `${b.name} · EMF ${v}`;
        el.addEventListener('click', () => { window.location.href = `/building?id=${encodeURIComponent(b.id)}`; });
        el.addEventListener('mouseenter', () => { el.style.boxShadow = '0 0 0 2px var(--primary-glow)'; });
        el.addEventListener('mouseleave', () => { el.style.boxShadow = ''; });
        map.appendChild(el);
      });
    }

    requestAnimationFrame(paint);
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, []);

  return (
    <div ref={mapRef} style={{ position: 'relative', height: 340, background: 'rgba(2,6,23,0.4)', borderRadius: 10, overflow: 'hidden' }} />
  );
}

const AI_SUGGESTIONS = [
  { icon: '💡', title: 'Dim Block I corridor lights 30%', desc: 'Occupancy under 12% between 18:00–22:00. Saves ~38 kWh/day.', save: '-38 kWh / day' },
  { icon: '🌡️', title: 'Raise HVAC setpoint in Block E by 1°C', desc: 'Outdoor 18°C, indoor avg 22.4°C. No comfort impact projected.', save: '-72 kWh / day' },
  { icon: '📡', title: 'Reduce AP power in Block D ground floor', desc: 'Coverage redundant with Block I. EMF drops to 28.', save: 'EMF -14 pts' },
];

const AI_LOG = [
  { ts: '14:02', what: 'Block D · F0 · AP-3D7C → power 18 → 14 dBm', delta: 'EMF -8' },
  { ts: '13:48', what: 'Block I · F2 · AP-21AA → power 16 → 13 dBm', delta: 'EMF -5' },
  { ts: '13:30', what: 'Block E · F1 · HVAC setpoint 21.5 → 22.5 °C', delta: '-12 kWh' },
  { ts: '13:10', what: 'Block J · corridor lights → schedule shift', delta: '-4 kWh' },
  { ts: '12:55', what: 'Block A · F3 · 5 GHz radio off (peak coverage redundant)', delta: 'EMF -11' },
  { ts: '12:14', what: 'Block C · projector array → standby after 5 min idle', delta: '-3 kWh' },
  { ts: '11:48', what: 'Block K · AP power normalized to band-class B', delta: 'EMF -3' },
];

function EmfTrendChart() {
  const series = Object.keys(MOCK.emfByZone).map(z => ({
    name: MOCK.ZONES[z].name,
    color: ZONE_COLORS[z],
    data: MOCK.emfByZone[z].map(p => p.indexValue),
  }));

  const W = 1200, H = 220;
  const pad = { l: 30, r: 12, t: 10, b: 24 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const N = 24;

  const thrY = pad.t + (1 - 60 / 100) * innerH;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {/* grid */}
        {[0, 1, 2, 3, 4].map(g => {
          const y = pad.t + (g / 4) * innerH;
          return (
            <g key={g}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.05)" />
              <text x={4} y={y + 4} fill="rgba(255,255,255,0.35)" fontSize={10} fontFamily="JetBrains Mono">{100 - g * 25}</text>
            </g>
          );
        })}
        {/* threshold line */}
        <line x1={pad.l} x2={W - pad.r} y1={thrY} y2={thrY} stroke="var(--warning)" strokeDasharray="4 4" />
        <text x={W - pad.r - 2} y={thrY - 4} fill="var(--warning)" fontSize={10} fontFamily="JetBrains Mono" textAnchor="end">safe ≤ 60</text>
        {/* lines */}
        {series.map(ser => {
          const d = ser.data.map((v, i) => {
            const x = pad.l + (i / (N - 1)) * innerW;
            const y = pad.t + innerH - (v / 100) * innerH;
            return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
          }).join(' ');
          return <path key={ser.name} d={d} fill="none" stroke={ser.color} strokeWidth={1.6} />;
        })}
      </svg>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-2)', marginTop: 6 }}>
        {series.map(s => (
          <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }}></span>{s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function GreenPage() {
  const [activeTab, setActiveTab] = useState('Today');

  const energySeries = Object.keys(MOCK.energyByZone).map(z => ({
    name: MOCK.ZONES[z].name,
    color: ZONE_COLORS[z],
    data: MOCK.energyByZone[z].map(p => ({ ts: p.ts, value: p.kWh })),
  }));

  const aps = MOCK.DEVICES.filter(d => d.type === 'ap').slice(0, 14);

  return (
    <AppShell active="green" crumbs={[{ label: 'Operations' }, { label: 'Green & EMF' }]}>
      <header className="page-hd">
        <div className="row between">
          <div>
            <h1>Green &amp; Health</h1>
            <p>Energy intelligence and electromagnetic-field exposure across all five poles. AI tuning enabled.</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="chip ok"><span className="dot"></span>AI optimization · ON</span>
            <button className="btn">Override</button>
            <button className="btn primary">Apply recommendations</button>
          </div>
        </div>
      </header>

      <div className="page-bd grid grid-12" style={{ gap: 14 }}>

        {/* Energy panel */}
        <div className="card span-7">
          <div className="card-hd">
            <div>
              <h3>Energy panel</h3>
              <div className="muted" style={{ fontSize: 11 }}>Today · all 12 buildings</div>
            </div>
            <div className="tabs">
              {['Today', 'Week', 'Month'].map(t => (
                <span key={t} className={'tab' + (activeTab === t ? ' active' : '')} onClick={() => setActiveTab(t)}>{t}</span>
              ))}
            </div>
          </div>
          <div className="card-bd col" style={{ gap: 18 }}>
            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
              <div>
                <div className="label">Total today</div>
                <div className="mono" style={{ fontSize: 30, fontWeight: 600 }}>3,184<span style={{ color: 'var(--text-2)', fontSize: 14 }}> kWh</span></div>
                <div className="k-trend down">↓ 4.2% vs yesterday</div>
              </div>
              <div>
                <div className="label">CO₂ avoided</div>
                <div className="mono" style={{ fontSize: 30, fontWeight: 600, color: 'var(--primary-soft)' }}>128<span style={{ color: 'var(--text-2)', fontSize: 14 }}> kg</span></div>
                <div className="muted" style={{ fontSize: 11 }}>via AI dim + HVAC</div>
              </div>
              <div>
                <div className="label">Solar coverage</div>
                <div className="mono" style={{ fontSize: 30, fontWeight: 600 }}>22<span style={{ color: 'var(--text-2)', fontSize: 14 }}>%</span></div>
                <div className="muted" style={{ fontSize: 11 }}>peak 41% · 13:00</div>
              </div>
            </div>

            {/* Donut + legend */}
            <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 16, alignItems: 'center' }}>
              <DonutChart />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                {DONUT_PARTS.map(p => (
                  <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.02)', border: '1px solid var(--line)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-2)' }}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: p.color }}></span>
                      {p.name}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>{p.value} kWh · {(p.value / DONUT_TOTAL * 100 | 0)}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hourly trend */}
            <div>
              <div className="label" style={{ marginBottom: 6 }}>Hourly load · today</div>
              <StackedArea series={energySeries} height={180} />
            </div>

            {/* AI suggestions */}
            <div>
              <div className="label" style={{ marginBottom: 6 }}>AI-suggested optimizations</div>
              {AI_SUGGESTIONS.map((s, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 12, alignItems: 'flex-start', padding: 12, borderRadius: 10, background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.20)', marginBottom: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(16,185,129,0.15)', display: 'grid', placeItems: 'center', color: 'var(--primary-soft)', fontSize: 16 }}>{s.icon}</div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{s.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>{s.desc}</div>
                    <div style={{ fontSize: 11, color: 'var(--primary-soft)', fontFamily: 'var(--font-mono)', marginTop: 4 }}>{s.save}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn ghost" style={{ padding: '6px 10px', fontSize: 11 }}>Skip</button>
                    <button className="btn primary" style={{ padding: '6px 12px', fontSize: 11 }}>Apply</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* EMF panel */}
        <div className="card span-5">
          <div className="card-hd">
            <div>
              <h3>EMF panel</h3>
              <div className="muted" style={{ fontSize: 11 }}>Index per building · &lt; 60 = safe</div>
            </div>
            <span className="chip ok"><span className="dot"></span>within ICNIRP</span>
          </div>
          <div className="card-bd col" style={{ gap: 14 }}>
            <EmfMap />

            {/* AP transmit power */}
            <div>
              <div className="label" style={{ marginBottom: 6 }}>AP transmit power</div>
              <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr 80px 60px 80px', gap: 10, alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--line)', fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                <span>AP</span><span>Building / Room</span><span>Channel</span><span>Power</span><span>Current</span>
              </div>
              <div style={{ maxHeight: 170, overflowY: 'auto' }}>
                {aps.map(d => {
                  const power = (10 + (d.id.charCodeAt(d.id.length - 1) % 10)).toFixed(1);
                  const pct = (parseFloat(power) / 20 * 100).toFixed(0);
                  return (
                    <div key={d.id} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 80px 60px 80px', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 12 }}>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{d.id.slice(-6)}</span>
                      <span>{d.buildingId} · {d.roomId.split('-').slice(-1)[0]}</span>
                      <span className="mono muted">ch {1 + (d.vlan % 11)}</span>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>{power} dBm</span>
                      <span style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden' }}>
                        <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct + '%', background: 'var(--accent)', borderRadius: 99 }}></span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI log */}
            <div>
              <div className="label" style={{ marginBottom: 6 }}>AI power adjustments · today</div>
              <div style={{ maxHeight: 140, overflowY: 'auto' }}>
                {AI_LOG.map((l, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, padding: '8px 0', borderBottom: '1px dashed var(--line)', fontSize: 12 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-3)', width: 70 }}>{l.ts}</span>
                    <span>{l.what}</span>
                    <span style={{ color: 'var(--primary-soft)', fontFamily: 'var(--font-mono)', marginLeft: 'auto' }}>{l.delta}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* EMF trend chart */}
        <div className="card span-12">
          <div className="card-hd">
            <h3>EMF exposure trend · 24h average per zone</h3>
          </div>
          <div className="card-bd">
            <EmfTrendChart />
          </div>
        </div>

      </div>
    </AppShell>
  );
}
