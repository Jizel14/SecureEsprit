'use client';

import { useState, useMemo } from 'react';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import { BarChart, colorScale } from '@/lib/charts';

const EVT_TYPES = ['Port Violation', 'ACL Drop', 'VPN Failure', 'Intrusion Attempt', 'Suspicious DHCP', 'Rogue AP', 'Failed Login', 'Cert Renewal', 'Policy Update'];

function BuildingHourHeatmap() {
  const buildings = MOCK.BUILDINGS.map(b => b.id);
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));

  // Count events per building per hour (from MOCK.SECURITY_EVENTS)
  const counts: Record<string, number[]> = {};
  buildings.forEach(b => { counts[b] = Array(24).fill(0); });
  MOCK.SECURITY_EVENTS.forEach(e => {
    const h = new Date(e.ts).getHours();
    if (counts[e.building]) counts[e.building][h]++;
  });
  const maxCount = Math.max(1, ...Object.values(counts).flat());

  const cellW = 24;
  const cellH = 20;
  const paddingLeft = 40;
  const paddingTop = 20;
  const W = paddingLeft + cellW * 24 + 10;
  const H = paddingTop + cellH * buildings.length + 20;

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ fontSize: 9, fontFamily: 'var(--font-mono)' }}>
        {/* Hour labels */}
        {hours.map((h, i) => (
          <text key={h} x={paddingLeft + i * cellW + cellW / 2} y={14} textAnchor="middle" fill="rgba(255,255,255,0.4)">{h}</text>
        ))}
        {buildings.map((bid, ri) => (
          <g key={bid}>
            {/* Building label */}
            <text x={paddingLeft - 4} y={paddingTop + ri * cellH + cellH / 2 + 3} textAnchor="end" fill="rgba(255,255,255,0.5)">{bid}</text>
            {hours.map((h, ci) => {
              const val = counts[bid][ci];
              const t = val / maxCount;
              const bg = t > 0 ? colorScale(t) : 'rgba(255,255,255,0.03)';
              return (
                <g key={h}>
                  <rect
                    x={paddingLeft + ci * cellW + 1}
                    y={paddingTop + ri * cellH + 1}
                    width={cellW - 2}
                    height={cellH - 2}
                    rx={2}
                    fill={bg}
                  />
                  {val > 0 && (
                    <text
                      x={paddingLeft + ci * cellW + cellW / 2}
                      y={paddingTop + ri * cellH + cellH / 2 + 3}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.8)"
                      fontSize={8}
                    >{val}</text>
                  )}
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function SecurityPage() {
  const [fSev, setFSev] = useState('');
  const [fTyp, setFTyp] = useState('');
  const [fBld, setFBld] = useState('');

  const SEED_NOW = MOCK.now;

  const filteredEvents = useMemo(() => {
    return MOCK.SECURITY_EVENTS.filter(e => {
      if (fSev && e.severity !== fSev) return false;
      if (fTyp && e.type !== fTyp) return false;
      if (fBld && e.building !== fBld) return false;
      return true;
    });
  }, [fSev, fTyp, fBld]);

  const critCount = MOCK.SECURITY_EVENTS.filter(e => e.severity === 'critical' && SEED_NOW - e.ts < 24 * 3600 * 1000).length;
  const warnCount = MOCK.SECURITY_EVENTS.filter(e => e.severity === 'warning' && SEED_NOW - e.ts < 24 * 3600 * 1000).length;

  const sevBarGroups = MOCK.BUILDINGS.map(b => {
    const all = MOCK.SECURITY_EVENTS.filter(e => e.building === b.id);
    return {
      label: b.id,
      values: [
        all.filter(e => e.severity === 'critical').length,
        all.filter(e => e.severity === 'warning').length,
        all.filter(e => e.severity === 'info').length,
      ],
      colors: ['var(--critical)', 'var(--warning)', 'var(--info)'],
    };
  });

  // Group events by day for timeline
  const grouped: { day: string; events: typeof filteredEvents }[] = [];
  let lastDay = '';
  filteredEvents.slice(0, 80).forEach(e => {
    const d = new Date(e.ts);
    const day = d.toDateString();
    if (day !== lastDay) {
      grouped.push({ day, events: [] });
      lastDay = day;
    }
    grouped[grouped.length - 1].events.push(e);
  });

  return (
    <AppShell active="sec" crumbs={[{ label: 'Operations' }, { label: 'Security' }]}>
      <header className="page-hd">
        <div className="row between">
          <div>
            <h1>Security Operations</h1>
            <p>Last 7 days · port-security, ACL drops, VPN failures, intrusion attempts and rogue access points</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn">Export incidents</button>
            <button className="btn primary">+ Create rule</button>
          </div>
        </div>
      </header>

      <div className="page-bd col" style={{ gap: 14 }}>

        {/* KPI strip */}
        <div className="grid grid-12">
          <div className="card kpi span-3">
            <div className="k-label">Critical · 24h</div>
            <div className="k-value mono" style={{ color: 'var(--critical)' }}>{critCount}</div>
            <div className="k-trend down">↓ 2 vs prev day</div>
          </div>
          <div className="card kpi span-3">
            <div className="k-label">Warnings · 24h</div>
            <div className="k-value mono" style={{ color: 'var(--warning)' }}>{warnCount}</div>
            <div className="k-trend up">↑ 3 vs prev day</div>
          </div>
          <div className="card kpi span-3">
            <div className="k-label">VPN sessions</div>
            <div className="k-value mono">214</div>
            <div className="k-trend up">2 failed handshakes</div>
          </div>
          <div className="card kpi span-3">
            <div className="k-label">Mean response</div>
            <div className="k-value mono">3.4<span className="unit">s</span></div>
            <div className="k-trend up">SLA: 5s</div>
          </div>
        </div>

        {/* Timeline + Heatmap */}
        <div className="grid grid-12">
          <div className="card span-7">
            <div className="card-hd">
              <div>
                <h3>Event timeline</h3>
                <div className="muted" style={{ fontSize: 11 }}><span>{filteredEvents.length}</span> events streamed</div>
              </div>
              <div className="row" style={{ gap: 6 }}>
                <div className="input">
                  <select value={fSev} onChange={e => setFSev(e.target.value)}>
                    <option value="">All severity</option>
                    <option value="critical">Critical</option>
                    <option value="warning">Warning</option>
                    <option value="info">Info</option>
                    <option value="ok">OK</option>
                  </select>
                </div>
                <div className="input">
                  <select value={fTyp} onChange={e => setFTyp(e.target.value)}>
                    <option value="">All types</option>
                    {EVT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="input">
                  <select value={fBld} onChange={e => setFBld(e.target.value)}>
                    <option value="">All buildings</option>
                    {MOCK.BUILDINGS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* Severity legend */}
            <div style={{ display: 'flex', gap: 14, padding: '10px 16px', borderBottom: '1px solid var(--line)', fontSize: 11 }}>
              {[
                { color: 'var(--critical)', label: 'Critical' },
                { color: 'var(--warning)', label: 'Warning' },
                { color: 'var(--info)', label: 'Info' },
                { color: 'var(--ok)', label: 'Resolved' },
              ].map(({ color, label }) => (
                <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-2)' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: color }}></span>{label}
                </span>
              ))}
            </div>

            <div className="card-bd" style={{ padding: 0 }}>
              <div className="scroll" style={{ position: 'relative', padding: '18px 22px', maxHeight: 540, overflowY: 'auto' }}>
                {/* timeline vertical line */}
                <div style={{ position: 'absolute', top: 18, bottom: 18, left: 34, width: 1, background: 'var(--line)' }}></div>

                {grouped.map(({ day, events }) => (
                  <div key={day}>
                    <div style={{ margin: '10px 0 14px 0', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.12em', textTransform: 'uppercase', paddingLeft: 36 }}>
                      {day === new Date(SEED_NOW).toDateString() ? 'Today' : day}
                    </div>
                    {events.map(e => {
                      const sevClass = e.severity === 'critical' ? 'crit' : e.severity === 'warning' ? 'warn' : e.severity === 'ok' ? 'ok' : '';
                      const dotColor = e.severity === 'critical' ? 'var(--critical)' : e.severity === 'warning' ? 'var(--warning)' : e.severity === 'ok' ? 'var(--ok)' : 'var(--info)';
                      const chipCls = e.severity === 'critical' ? 'crit' : e.severity === 'warning' ? 'warn' : e.severity === 'ok' ? 'ok' : 'info';
                      return (
                        <div key={e.id} style={{ position: 'relative', paddingLeft: 36, marginBottom: 14 }}>
                          {/* dot */}
                          <div style={{
                            position: 'absolute', left: 11, top: 6, width: 9, height: 9,
                            borderRadius: '50%', background: dotColor,
                            boxShadow: `0 0 0 3px ${dotColor}26`,
                          }}></div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', marginBottom: 3 }}>
                            {new Date(e.ts).toLocaleTimeString()} · {e.id}
                          </div>
                          <div style={{ background: 'rgba(255,255,255,0.025)', border: `1px solid ${e.severity === 'critical' ? 'rgba(239,68,68,0.30)' : 'var(--line)'}`, borderRadius: 10, padding: '10px 14px', transition: 'all .15s' }}>
                            <div style={{ fontSize: 13 }}>{e.message}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 4, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                              <span className={`chip ${chipCls}`}><span className="dot"></span>{e.severity.toUpperCase()}</span>
                              <span className="chip">{e.type}</span>
                              <span className="chip">{e.building} · {MOCK.ZONES[e.zone]?.name}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card span-5">
            <div className="card-hd">
              <div>
                <h3>Heatmap · events per building × hour</h3>
                <div className="muted" style={{ fontSize: 11 }}>Last 24h · darker = more events</div>
              </div>
            </div>
            <div className="card-bd">
              <BuildingHourHeatmap />
            </div>
          </div>
        </div>

        {/* Severity by building */}
        <div className="grid grid-12">
          <div className="card span-12">
            <div className="card-hd">
              <h3>Severity by building · last 7d</h3>
            </div>
            <div className="card-bd">
              <BarChart groups={sevBarGroups} height={220} />
              <div className="row" style={{ gap: 14, fontSize: 11, color: 'var(--text-2)', marginTop: 6 }}>
                {[
                  { color: 'var(--critical)', label: 'Critical' },
                  { color: 'var(--warning)', label: 'Warning' },
                  { color: 'var(--info)', label: 'Info' },
                ].map(({ color, label }) => (
                  <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: color }}></span>{label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    </AppShell>
  );
}
