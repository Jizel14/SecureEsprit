'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import { Sparkline, StackedArea, BarChart, Hbar, Gauge, colorScale } from '@/lib/charts';

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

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

function TopDownHeatmap({ metric }: { metric: string }) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    function render() {
      if (!map) return;
      // remove old building blocks (but keep legend)
      map.querySelectorAll('.b').forEach(n => n.remove());

      const xs = MOCK.BUILDINGS.map(b => b.pos[0]);
      const ys = MOCK.BUILDINGS.map(b => b.pos[1]);
      const minX = Math.min(...xs) - 12;
      const maxX = Math.max(...xs) + 12;
      const minY = Math.min(...ys) - 12;
      const maxY = Math.max(...ys) + 12;
      const W = map.clientWidth;
      const H = map.clientHeight;
      const sx = W / (maxX - minX);
      const sy = H / (maxY - minY);

      const vals = MOCK.BUILDINGS.map(b => {
        const s = MOCK.buildingState[b.id];
        return (s as unknown as Record<string, number>)[metric] ?? 0;
      });
      const maxV = Math.max(...vals);
      const minV = Math.min(...vals);

      MOCK.BUILDINGS.forEach(b => {
        const s = MOCK.buildingState[b.id];
        const v = (s as unknown as Record<string, number>)[metric] ?? 0;
        const t = (v - minV) / (maxV - minV || 1);
        const fp = b.footprint;
        const px = (b.pos[0] - minX) * sx - (fp[0] / 2) * sx;
        const py = (b.pos[1] - minY) * sy - (fp[1] / 2) * sy;
        const w = fp[0] * sx;
        const h = fp[1] * sy;

        const el = document.createElement('div');
        el.className = 'b';
        el.style.position = 'absolute';
        el.style.borderRadius = '4px';
        el.style.display = 'grid';
        el.style.placeItems = 'center';
        el.style.color = 'rgba(255,255,255,0.85)';
        el.style.fontFamily = 'var(--font-mono)';
        el.style.fontSize = '10px';
        el.style.fontWeight = '600';
        el.style.border = '1px solid rgba(255,255,255,0.10)';
        el.style.cursor = 'pointer';
        el.style.transition = 'all .25s';
        el.style.left = px + 'px';
        el.style.top = py + 'px';
        el.style.width = w + 'px';
        el.style.height = h + 'px';
        el.style.background = colorScale(t).replace(/[0-9.]+\)/, '0.55)');

        const label = metric === 'emf' ? String(v)
          : metric === 'kWh' ? v + 'kWh'
          : metric === 'alerts' ? v + ' alt'
          : Math.round(v * 100) + '%';

        el.innerHTML = `<div>${b.id}<div style="font-size:9px;color:rgba(255,255,255,0.6);margin-top:1px">${label}</div></div>`;
        el.addEventListener('click', () => { window.location.href = `/building?id=${encodeURIComponent(b.id)}`; });
        el.addEventListener('mouseenter', () => { el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 0 0 2px var(--primary-glow)'; });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; el.style.boxShadow = ''; });
        map.appendChild(el);
      });

      // Legend
      if (!map.querySelector('.legend-bar')) {
        const lb = document.createElement('div');
        lb.className = 'legend-bar';
        lb.style.cssText = 'position:absolute;bottom:10px;right:10px;display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(15,23,42,0.7);border:1px solid var(--line);border-radius:8px;font-size:10px;color:var(--text-2);';
        lb.innerHTML = '<span>low</span><span style="width:80px;height:8px;border-radius:99px;background:linear-gradient(90deg,#34d399,#fbbf24,#ef4444)"></span><span>high</span>';
        map.appendChild(lb);
      }
    }

    requestAnimationFrame(render);
    window.addEventListener('resize', render);
    return () => window.removeEventListener('resize', render);
  }, [metric]);

  return (
    <div
      ref={mapRef}
      style={{ position: 'relative', height: 320, background: 'rgba(2,6,23,0.4)', borderRadius: 10, overflow: 'hidden' }}
    />
  );
}

export default function DashboardPage() {
  const [activeMetric, setActiveMetric] = useState('emf');
  const [activeBwTab, setActiveBwTab] = useState('24h');
  const [devSpark, setDevSpark] = useState<number[]>([]);
  const [kwhSpark, setKwhSpark] = useState<number[]>([]);
  const [emfSpark, setEmfSpark] = useState<number[]>([]);
  const [kpiDev, setKpiDev] = useState(347);
  const [kpiKwh, setKpiKwh] = useState(3184);
  const [kpiEmf, setKpiEmf] = useState(38.6);
  const [lastRefresh, setLastRefresh] = useState('just now');

  useEffect(() => {
    setDevSpark(genSpark(36, 320, 350));
    setKwhSpark(genSpark(36, 110, 175));
    setEmfSpark(genSpark(36, 30, 50));

    let dev = 347, kwh = 3184, emf = 38.6;
    const iv = setInterval(() => {
      dev += Math.random() < 0.5 ? -1 : 1;
      dev = Math.max(340, Math.min(348, dev));
      kwh += (Math.random() - 0.4) * 6;
      kwh = Math.max(3050, Math.min(3320, kwh));
      emf += (Math.random() - 0.5) * 0.6;
      emf = Math.max(30, Math.min(50, emf));
      setKpiDev(Math.round(dev));
      setKpiKwh(Math.round(kwh));
      setKpiEmf(+emf.toFixed(1));
      setLastRefresh(new Date().toLocaleTimeString());
    }, 2200);
    return () => clearInterval(iv);
  }, []);

  const bwSeries = Object.keys(MOCK.bandwidthByZone).map(z => ({
    name: MOCK.ZONES[z].name,
    color: ZONE_COLORS[z],
    data: MOCK.bandwidthByZone[z].map(p => ({ ts: p.ts, value: p.mbps })),
  }));

  const energyGroups = Object.keys(MOCK.energyByZone).map(z => {
    const today = MOCK.energyByZone[z].reduce((s, p) => s + p.kWh, 0);
    const yest = today * 0.98;
    return {
      label: z.slice(0, 4),
      values: [today, yest],
      colors: ['var(--primary)', 'var(--primary)'],
    };
  });

  const emfTop = Object.keys(MOCK.emfByZone).map(z => {
    const last = MOCK.emfByZone[z][MOCK.emfByZone[z].length - 1];
    return {
      label: MOCK.ZONES[z].name.split(' ')[0],
      value: last.indexValue,
      threshold: 60,
      color: last.indexValue > 60 ? 'var(--critical)' : last.indexValue > 45 ? 'var(--warning)' : 'var(--ok)',
    };
  }).sort((a, b) => b.value - a.value).slice(0, 5);

  const metrics = [
    { key: 'emf', label: 'EMF' },
    { key: 'kWh', label: 'Energy' },
    { key: 'alerts', label: 'Alerts' },
    { key: 'occ', label: 'Occupancy' },
  ];

  return (
    <AppShell active="dash" crumbs={[{ label: 'Operations' }, { label: 'Dashboard' }]}>
      <header className="page-hd">
        <div className="row between">
          <div>
            <h1>Operations Dashboard</h1>
            <p>Real-time KPIs across connectivity, security and energy. Last refresh <span className="mono">{lastRefresh}</span>.</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="chip"><span className="dot" style={{ background: 'var(--text-3)' }}></span>Range · Today</span>
            <button className="btn ghost" style={{ fontSize: 12 }}>↻ Refresh</button>
            <button className="btn primary" style={{ fontSize: 12 }}>Export PDF</button>
          </div>
        </div>
      </header>

      <div className="page-bd col" style={{ gap: 18 }}>

        {/* KPI Row */}
        <div className="grid grid-12">
          <div className="card kpi span-3">
            <div className="k-label">Active devices</div>
            <div className="k-value">{kpiDev} <span className="unit">/ 348</span></div>
            <div className="row between">
              <div className="k-trend up">↑ 6 vs yesterday</div>
              <div style={{ width: 80, height: 24 }}>
                {devSpark.length > 0 && <Sparkline data={devSpark} width={80} height={24} stroke="var(--accent)" fill="var(--accent)" />}
              </div>
            </div>
          </div>

          <div className="card kpi span-3" style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: 10 }}>
            <div>
              <div className="k-label">Network uptime · 24h</div>
              <div className="k-value mono">99.7<span className="unit">%</span></div>
              <div className="k-trend up">↑ 0.04 pts</div>
            </div>
            <Gauge value={99.7} size={90} color="var(--primary)" />
          </div>

          <div className="card kpi span-3">
            <div className="k-label">Energy today</div>
            <div className="k-value mono">{kpiKwh.toLocaleString()} <span className="unit">kWh</span></div>
            <div className="row between">
              <div className="k-trend down">↓ 4.2% vs yesterday</div>
              <div style={{ width: 80, height: 24 }}>
                {kwhSpark.length > 0 && <Sparkline data={kwhSpark} width={80} height={24} stroke="var(--primary)" fill="var(--primary)" />}
              </div>
            </div>
          </div>

          <div className="card kpi span-3">
            <div className="k-label">Avg EMF index</div>
            <div className="k-value mono">{kpiEmf.toFixed(1)}<span className="unit">/100</span></div>
            <div className="row between">
              <div className="k-trend up">within safe range</div>
              <div style={{ width: 80, height: 24 }}>
                {emfSpark.length > 0 && <Sparkline data={emfSpark} width={80} height={24} stroke="#fbbf24" fill="#fbbf24" />}
              </div>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-12">
          <div className="card span-7">
            <div className="card-hd">
              <div>
                <h3>Bandwidth by zone · last 24h</h3>
                <div className="muted" style={{ fontSize: 11 }}>Stacked Mbps from edge collectors</div>
              </div>
              <div className="tabs">
                {['24h', '7d', '30d'].map(t => (
                  <span key={t} className={'tab' + (activeBwTab === t ? ' active' : '')} onClick={() => setActiveBwTab(t)}>{t}</span>
                ))}
              </div>
            </div>
            <div className="card-bd">
              <StackedArea series={bwSeries} height={240} />
            </div>
          </div>

          <div className="card span-5">
            <div className="card-hd">
              <div>
                <h3>Energy consumption by zone</h3>
                <div className="muted" style={{ fontSize: 11 }}>Today vs yesterday · kWh</div>
              </div>
            </div>
            <div className="card-bd">
              <BarChart groups={energyGroups} height={240} />
              <div className="row" style={{ gap: 18, fontSize: 11, color: 'var(--text-2)', marginTop: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--primary)' }}></span>Today
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--primary)', opacity: 0.55 }}></span>Yesterday
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Events + EMF */}
        <div className="grid grid-12">
          <div className="card span-7">
            <div className="card-hd">
              <div>
                <h3>Live security events</h3>
                <div className="muted" style={{ fontSize: 11 }}>Streaming · auto-scrolling</div>
              </div>
              <span className="chip ok"><span className="dot"></span>connected</span>
            </div>
            <div className="card-bd">
              <div className="events-feed scroll" style={{ maxHeight: 320, overflowY: 'auto' }}>
                {MOCK.SECURITY_EVENTS.slice(0, 12).map(e => {
                  const sevCls = e.severity === 'critical' ? 'crit' : e.severity === 'warning' ? 'warn' : e.severity === 'ok' ? 'ok' : 'info';
                  const ago = Math.max(0, Math.round((Date.now() - e.ts) / 1000));
                  const agoStr = ago < 60 ? ago + 's' : ago < 3600 ? Math.round(ago / 60) + 'm' : Math.round(ago / 3600) + 'h';
                  return (
                    <div key={e.id} className={`evt ${sevCls}`}>
                      <span className="ts">{new Date(e.ts).toLocaleTimeString()}</span>
                      <span>
                        <div className="msg">{e.message}</div>
                        <div className="meta">{e.type} · {e.severity.toUpperCase()} · {e.building} ({MOCK.ZONES[e.zone]?.name})</div>
                      </span>
                      <span className="ts">{agoStr}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card span-5">
            <div className="card-hd">
              <div>
                <h3>Top 5 highest-EMF zones</h3>
                <div className="muted" style={{ fontSize: 11 }}>Threshold marker · 60</div>
              </div>
            </div>
            <div className="card-bd">
              <Hbar items={emfTop} max={100} />
            </div>
          </div>
        </div>

        {/* Heatmap */}
        <div className="grid grid-12">
          <div className="card span-12">
            <div className="card-hd">
              <div>
                <h3>Campus heatmap · top-down</h3>
                <div className="muted" style={{ fontSize: 11 }}>Click any block to drill in</div>
              </div>
              <div className="tabs">
                {metrics.map(m => (
                  <span
                    key={m.key}
                    className={'tab' + (activeMetric === m.key ? ' active' : '')}
                    onClick={() => setActiveMetric(m.key)}
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
            <div className="card-bd">
              <TopDownHeatmap metric={activeMetric} />
            </div>
          </div>
        </div>

      </div>
    </AppShell>
  );
}
