'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import { Sparkline } from '@/lib/charts';
import type { Device } from '@/lib/mockData';

function StatusChip({ status }: { status: string }) {
  if (status === 'online') return <span className="chip ok"><span className="dot"></span>online</span>;
  if (status === 'warning') return <span className="chip warn"><span className="dot"></span>warning</span>;
  return <span className="chip crit"><span className="dot"></span>offline</span>;
}

function DeviceDrawer({ device, onClose }: { device: Device; onClose: () => void }) {
  const last = device.readings[device.readings.length - 1];
  const first = device.readings[0];
  const trend = ((last - first) / (first || 1)) * 100;

  return (
    <>
      <div className="drawer-backdrop open" onClick={onClose} />
      <aside className="drawer open">
        <div className="drawer-hd">
          <div>
            <div className="label">{device.typeName} · {device.type.toUpperCase()}</div>
            <div style={{ fontWeight: 600, fontSize: 15 }}>{device.name}</div>
          </div>
          <button className="btn icon" onClick={onClose} aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6l-12 12" />
            </svg>
          </button>
        </div>
        <div className="drawer-bd">
          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--line)' }}>
            <div className="row between">
              <div className="label">Live reading</div>
              <StatusChip status={device.status} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 600 }}>{last.toFixed(device.unit === 'kW' ? 2 : 1)}</span>
              <span style={{ color: 'var(--text-2)', fontSize: 14 }}>{device.unit}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: trend >= 0 ? 'var(--ok)' : 'var(--warning)' }} className="mono">
                {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Sparkline data={device.readings} height={38} stroke="var(--primary)" fill="var(--primary)" />
            </div>
            <div className="mono muted" style={{ fontSize: 10, marginTop: 4 }}>Last 50 readings</div>
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="label" style={{ marginBottom: 6 }}>Identity</div>
            {[
              ['Device ID', device.id],
              ['Type', `${device.typeName} (${device.type})`],
              ['IP / MAC', `${device.ip} · ${device.mac}`],
              ['VLAN', `VLAN ${device.vlan}`],
              ['Room / Floor', `${device.roomId.split('-').slice(-1)[0]} · F${device.floorId.split('-F')[1]}`],
              ['Last seen', device.lastSeen],
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
                <span>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{val}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button className="btn">Ping</button>
            <button className="btn">Reboot</button>
            <button className="btn ghost">View logs</button>
            <Link href={`/building?id=${device.buildingId}`} className="btn">
              Open building →
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function DevicesPage() {
  const [query, setQuery] = useState('');
  const [fZone, setFZone] = useState('');
  const [fBuilding, setFBuilding] = useState('');
  const [fType, setFType] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [selected, setSelected] = useState<Device | null>(null);

  const buildingZoneMap = useMemo(() => {
    const m: Record<string, string> = {};
    MOCK.BUILDINGS.forEach(b => { m[b.id] = b.zone; });
    return m;
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return MOCK.DEVICES.filter(d => {
      const bz = buildingZoneMap[d.buildingId] || '';
      if (fZone && bz !== fZone) return false;
      if (fBuilding && d.buildingId !== fBuilding) return false;
      if (fType && d.type !== fType) return false;
      if (fStatus && d.status !== fStatus) return false;
      if (q && !(
        d.id.toLowerCase().includes(q) ||
        d.name.toLowerCase().includes(q) ||
        d.ip.includes(q) ||
        d.mac.toLowerCase().includes(q) ||
        d.roomId.toLowerCase().includes(q)
      )) return false;
      return true;
    });
  }, [query, fZone, fBuilding, fType, fStatus, buildingZoneMap]);

  const onlineCount = MOCK.DEVICES.filter(d => d.status === 'online').length;
  const warningCount = MOCK.DEVICES.filter(d => d.status === 'warning').length;
  const offlineCount = MOCK.DEVICES.filter(d => d.status === 'offline').length;

  const displayed = filtered.slice(0, 200);

  return (
    <AppShell active="devices" crumbs={[{ label: 'Operations' }, { label: 'Devices' }]}>
      <header className="page-hd">
        <div className="row between">
          <div>
            <h1>IoT Devices</h1>
            <p>{MOCK.DEVICES.length} endpoints across 12 buildings · auto-discovered via DHCP / mDNS / 802.1X</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn">Export CSV</button>
            <button className="btn">Ping all</button>
            <button className="btn primary">+ Onboard device</button>
          </div>
        </div>
      </header>

      <div className="page-bd col" style={{ gap: 14 }}>

        {/* Status pills + filters */}
        <div className="card thin">
          <div className="card-bd row between" style={{ padding: '14px 18px' }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--line)', fontSize: 12 }}>
                <span className="muted">Total</span><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text)', marginLeft: 6 }}>{MOCK.DEVICES.length}</span>
              </div>
              <div style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.30)', fontSize: 12 }}>
                <span style={{ color: 'var(--ok)' }}>Online</span><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text)', marginLeft: 6 }}>{onlineCount}</span>
              </div>
              <div style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.30)', fontSize: 12 }}>
                <span style={{ color: 'var(--warning)' }}>Warning</span><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text)', marginLeft: 6 }}>{warningCount}</span>
              </div>
              <div style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.30)', fontSize: 12 }}>
                <span style={{ color: 'var(--critical)' }}>Offline</span><span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text)', marginLeft: 6 }}>{offlineCount}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="input" style={{ minWidth: 280 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.5-4.5" /></svg>
                <input placeholder="Search by name, IP, MAC, room…" value={query} onChange={e => setQuery(e.target.value)} />
              </div>
              <div className="input">
                <select value={fZone} onChange={e => setFZone(e.target.value)}>
                  <option value="">All zones</option>
                  {Object.values(MOCK.ZONES).map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </div>
              <div className="input">
                <select value={fBuilding} onChange={e => setFBuilding(e.target.value)}>
                  <option value="">All buildings</option>
                  {MOCK.BUILDINGS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="input">
                <select value={fType} onChange={e => setFType(e.target.value)}>
                  <option value="">All types</option>
                  {MOCK.DEVICE_TYPES.map(t => <option key={t.type} value={t.type}>{t.icon} {t.name}</option>)}
                </select>
              </div>
              <div className="input">
                <select value={fStatus} onChange={e => setFStatus(e.target.value)}>
                  <option value="">All status</option>
                  <option value="online">Online</option>
                  <option value="warning">Warning</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-bd" style={{ padding: 0 }}>
            <div className="scroll" style={{ maxHeight: 'calc(100vh - 270px)', overflowY: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 32 }}><input type="checkbox" /></th>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Type</th>
                    <th>Building / Room</th>
                    <th>VLAN</th>
                    <th>IP / MAC</th>
                    <th>Status</th>
                    <th>Last seen</th>
                    <th>Reading</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map(d => (
                    <tr
                      key={d.id}
                      style={{ cursor: 'pointer' }}
                      className={selected?.id === d.id ? 'sel' : ''}
                      onClick={() => setSelected(d)}
                    >
                      <td><input type="checkbox" onClick={e => e.stopPropagation()} readOnly /></td>
                      <td className="mono">{d.id}</td>
                      <td>{d.name}</td>
                      <td><span className="chip">{d.typeIcon} {d.typeName}</span></td>
                      <td>{d.buildingId} · {d.roomId.split('-').slice(-1)[0]}</td>
                      <td className="mono">VLAN {d.vlan}</td>
                      <td className="mono">
                        {d.ip}<br />
                        <span className="muted" style={{ fontSize: 10 }}>{d.mac}</span>
                      </td>
                      <td><StatusChip status={d.status} /></td>
                      <td className="mono">{d.lastSeen}</td>
                      <td><span className="mono">{d.readings[d.readings.length - 1]} {d.unit}</span></td>
                      <td style={{ textAlign: 'right', paddingRight: 14 }}>
                        <button style={{ color: 'var(--text-3)', padding: 4, background: 'none', border: 'none', cursor: 'pointer' }} title="Open">↗</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="row between" style={{ padding: '10px 16px', borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--text-3)' }}>
              <span>{Math.min(200, filtered.length)} of {filtered.length} devices</span>
              <span className="row" style={{ gap: 8 }}>
                <span>Page 1 of {Math.ceil(filtered.length / 200)}</span>
                <button className="btn ghost" style={{ padding: '4px 8px', fontSize: 11 }}>‹</button>
                <button className="btn ghost" style={{ padding: '4px 8px', fontSize: 11 }}>›</button>
              </span>
            </div>
          </div>
        </div>

      </div>

      {selected && <DeviceDrawer device={selected} onClose={() => setSelected(null)} />}
    </AppShell>
  );
}
