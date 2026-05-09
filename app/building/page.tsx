'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { MOCK } from '@/lib/mockData';
import { Sparkline } from '@/lib/charts';
import type { Device, Room } from '@/lib/mockData';

const DEVICE_TYPE_COLORS: Record<string, string> = {
  online: '#34d399',
  warning: '#fbbf24',
  offline: '#ef4444',
};

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

function FloorSVG({
  rooms,
  devices,
  activeFilter,
  selectedDeviceId,
  onDeviceClick,
}: {
  rooms: Room[];
  devices: Device[];
  activeFilter: string;
  selectedDeviceId: string | null;
  onDeviceClick: (id: string) => void;
}) {
  const ox = 60, oy = 40, fW = 680, fH = 420;
  const cols = Math.max(1, Math.ceil(rooms.length / 2));
  const rW = fW / cols;
  const rH = fH / 2;

  const filteredDevices = (roomId: string) =>
    devices.filter(d => d.roomId === roomId && (activeFilter === 'all' || d.type === activeFilter));

  return (
    <svg
      viewBox={`0 0 ${800} ${540}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ width: '100%', height: '100%' }}
    >
      {/* outer stage */}
      <rect x={ox - 20} y={oy - 20} width={fW + 40} height={fH + 40} rx={12} fill="rgba(15,23,42,0.5)" stroke="rgba(255,255,255,0.07)" />
      <rect x={ox} y={oy} width={fW} height={fH} rx={8} fill="rgba(2,6,23,0.6)" stroke="rgba(255,255,255,0.10)" strokeWidth={1} />

      {/* grid */}
      {Array.from({ length: 21 }, (_, i) => (
        <line key={`vg${i}`} x1={ox + (fW / 20) * i} x2={ox + (fW / 20) * i} y1={oy} y2={oy + fH} stroke="rgba(255,255,255,0.03)" />
      ))}
      {Array.from({ length: 13 }, (_, i) => (
        <line key={`hg${i}`} x1={ox} x2={ox + fW} y1={oy + (fH / 12) * i} y2={oy + (fH / 12) * i} stroke="rgba(255,255,255,0.03)" />
      ))}

      {/* Rooms */}
      {rooms.map((rm, i) => {
        const cx = ox + (i % cols) * rW;
        const cy = oy + Math.floor(i / cols) * rH;
        const isSpecial = rm.type === 'Restaurant' || rm.type === 'Server Room' || rm.type === 'Amphi';
        const rd = filteredDevices(rm.id);

        return (
          <g key={rm.id}>
            <rect
              x={cx + 6} y={cy + 6} width={rW - 12} height={rH - 12} rx={6}
              fill={isSpecial ? 'rgba(16,185,129,0.06)' : 'rgba(255,255,255,0.025)'}
              stroke={isSpecial ? 'rgba(16,185,129,0.30)' : 'rgba(255,255,255,0.10)'}
            />
            <text x={cx + 14} y={cy + 20} fill="rgba(148,163,184,0.7)" fontSize={8} fontFamily="JetBrains Mono">{rm.name}</text>
            <text x={cx + 14} y={cy + 32} fill="rgba(226,232,240,0.85)" fontSize={10} fontFamily="Inter, sans-serif">{rm.type}</text>

            {rd.map((d, di) => {
              const ix = cx + 16 + (di % 4) * 34;
              const iy = cy + 50 + Math.floor(di / 4) * 32;
              const c = DEVICE_TYPE_COLORS[d.status] || '#34d399';
              const isSelected = d.id === selectedDeviceId;

              return (
                <g
                  key={d.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onDeviceClick(d.id)}
                >
                  <circle cx={ix + 10} cy={iy + 10} r={13} fill="rgba(15,23,42,0.85)" stroke={isSelected ? 'var(--primary)' : c} strokeWidth={isSelected ? 2.5 : 1.5} opacity={0.95} />
                  <text x={ix + 10} y={iy + 16} textAnchor="middle" fontSize={13} fill="#e2e8f0">{d.typeIcon}</text>
                  {d.status !== 'online' && (
                    <circle cx={ix + 18} cy={iy + 2} r={3.5} fill={c} />
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function DeviceDrawer({
  device,
  onClose,
}: {
  device: Device;
  onClose: () => void;
}) {
  const [readings, setReadings] = useState<number[]>(device.readings.slice());
  const [log, setLog] = useState<string[]>([]);

  const addLog = useCallback((action: string, id: string, extra?: string) => {
    const ts = new Date().toISOString().split('T')[1].slice(0, 8);
    setLog(prev => [`${ts} ${action} ${id}${extra ? ' ' + extra : ''}`, ...prev]);
  }, []);

  useEffect(() => {
    addLog('drawer.open', device.id, 'subscribing live readings');
    const iv = setInterval(() => {
      setReadings(prev => {
        const last = prev[prev.length - 1];
        let v = last + (Math.random() - 0.5) * (device.range[1] - device.range[0]) * 0.05;
        v = Math.max(device.range[0], Math.min(device.range[1], v));
        return [...prev.slice(1), +v.toFixed(2)];
      });
    }, 2000);
    return () => clearInterval(iv);
  }, [device.id, device.range]);

  const last = readings[readings.length - 1];
  const first = readings[0];
  const trend = ((last - first) / (first || 1)) * 100;

  const statusCls = device.status === 'online' ? 'ok' : device.status === 'warning' ? 'warn' : 'crit';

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
          <div style={{ marginTop: 0, padding: 12, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--line)' }}>
            <div className="row between">
              <div className="label">Live reading</div>
              <span className={`chip ${statusCls}`}><span className="dot"></span>{device.status}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 600 }}>
                {last.toFixed(device.unit === 'kW' ? 2 : 1)}
              </span>
              <span style={{ color: 'var(--text-2)', fontSize: 14 }}>{device.unit}</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: trend >= 0 ? 'var(--ok)' : 'var(--warning)' }} className="mono">
                {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
              </span>
            </div>
            <div style={{ marginTop: 8 }}>
              <Sparkline data={readings} height={38} stroke="var(--primary)" fill="var(--primary)" />
            </div>
            <div className="mono muted" style={{ fontSize: 10, marginTop: 4 }}>Last 50 readings · updates every 2s</div>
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
              <div key={label as string} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}>
                <span>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text)' }}>{String(val)}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button className="btn" onClick={() => addLog('action.ping', device.id, '→ replied 1.4 ms')}>Ping</button>
            <button className="btn" onClick={() => addLog('action.reboot', device.id, '→ ack received')}>Reboot</button>
            <button className="btn ghost">View logs</button>
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="label" style={{ marginBottom: 6 }}>Action log</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-2)', background: 'rgba(0,0,0,0.3)', padding: 10, borderRadius: 8, border: '1px solid var(--line)', maxHeight: 160, overflowY: 'auto', lineHeight: 1.5 }}>
              {log.map((l, i) => <div key={i}>{l}</div>)}
              {log.length === 0 && <span className="muted">No actions yet</span>}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

function BuildingInner() {
  const searchParams = useSearchParams();
  const buildingId = searchParams.get('id') || 'A';
  const B = MOCK.BUILDINGS.find(b => b.id === buildingId) || MOCK.BUILDINGS[0];
  const state = MOCK.buildingState[B.id];

  const [activeFloor, setActiveFloor] = useState(B.floors - 1);
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);

  const floorId = `${B.id}-F${activeFloor}`;
  const rooms = MOCK.ROOMS.filter(r => r.floorId === floorId);
  const floorDevices = MOCK.DEVICES.filter(d => d.floorId === floorId);
  const alertCount = floorDevices.filter(d => d.status !== 'online').length;

  const handleDeviceClick = (id: string) => {
    const d = MOCK.DEVICES.find(x => x.id === id);
    setSelectedDevice(d || null);
  };

  const zoneColor = ZONE_COLORS[B.zone] || 'var(--primary)';

  return (
    <AppShell
      active="campus"
      crumbs={[
        { label: 'Campus 3D', href: '/campus' },
        { label: `${B.name} · interior` },
      ]}
    >
      <section style={{ position: 'relative', height: 'calc(100vh - 56px)', display: 'grid', gridTemplateColumns: '300px 1fr' }}>

        {/* Floor rail */}
        <aside style={{ background: 'rgba(15,23,42,0.5)', borderRight: '1px solid var(--line)', padding: 18, overflowY: 'auto' }}>
          <div className="row between">
            <div>
              <div className="label">Building</div>
              <h2 style={{ margin: '2px 0 0 0', fontSize: 22, letterSpacing: '-0.01em' }}>{B.name}</h2>
              <div className="muted" style={{ fontSize: 12 }}>{MOCK.ZONES[B.zone]?.name}</div>
            </div>
            <Link href="/campus" className="btn ghost" style={{ padding: '6px 10px', fontSize: 12 }}>← Campus</Link>
          </div>

          {/* Building info */}
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--line)', margin: '14px 0' }}>
            {[
              ['Floors', B.floors],
              ['Devices', state.devices],
              ['Active alerts', state.alerts, state.alerts > 3 ? 'var(--critical)' : state.alerts ? 'var(--warning)' : 'var(--ok)'],
              ['EMF index', state.emf],
              ['Energy 24h', state.kWh + ' kWh'],
              ['Occupancy', (state.occ * 100 | 0) + '%'],
            ].map(([label, val, color]) => (
              <div key={label as string} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', fontSize: 12, color: 'var(--text-2)' }}>
                <span>{label}</span>
                <span style={{ color: (color as string) || 'var(--text)', fontFamily: 'var(--font-mono)' }}>{String(val)}</span>
              </div>
            ))}
          </div>

          {/* Floor list */}
          <div className="label">Floors</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 14 }}>
            {Array.from({ length: B.floors }, (_, i) => B.floors - 1 - i).map(f => {
              const fid = `${B.id}-F${f}`;
              const devs = MOCK.DEVICES.filter(d => d.floorId === fid).length;
              const alerts = MOCK.DEVICES.filter(d => d.floorId === fid && d.status !== 'online').length;
              const isActive = f === activeFloor;
              return (
                <div
                  key={f}
                  onClick={() => setActiveFloor(f)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '10px 12px', borderRadius: 10, cursor: 'pointer',
                    background: isActive ? 'rgba(16,185,129,0.10)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isActive ? 'rgba(16,185,129,0.30)' : 'var(--line)'}`,
                    transition: 'all .15s',
                  }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 600, color: isActive ? 'var(--primary-soft)' : 'var(--text)' }}>F{f}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{devs} devices · {alerts} alerts</div>
                  </div>
                  <div style={{ fontSize: 11, color: isActive ? 'var(--primary-soft)' : 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                    {f === B.floors - 1 ? 'roof' : f === 0 ? 'ground' : 'mid'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Device type filter */}
          <div style={{ marginTop: 18 }}>
            <div className="label">Filter devices</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              <button
                className={`chip filter${activeFilter === 'all' ? ' on' : ''}`}
                onClick={() => setActiveFilter('all')}
              >
                All
              </button>
              {MOCK.DEVICE_TYPES.map(t => (
                <button
                  key={t.type}
                  className={`chip filter${activeFilter === t.type ? ' on' : ''}`}
                  onClick={() => setActiveFilter(t.type)}
                >
                  {t.icon} {t.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Cutaway area */}
        <div style={{ position: 'relative', overflow: 'hidden' }}>
          {/* Floor SVG */}
          <FloorSVG
            rooms={rooms}
            devices={floorDevices}
            activeFilter={activeFilter}
            selectedDeviceId={selectedDevice?.id || null}
            onDeviceClick={handleDeviceClick}
          />

          {/* Top badge strip */}
          <div style={{ position: 'absolute', top: 14, left: 14, right: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', pointerEvents: 'none' }}>
            <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
              <span className="chip"><span className="dot"></span>Floor {activeFloor}{activeFloor === B.floors - 1 ? ' (top)' : activeFloor === 0 ? ' (ground)' : ''}</span>
              <span className="chip ok"><span className="dot"></span>{floorDevices.length} devices</span>
              <span className={`chip ${alertCount > 0 ? 'warn' : 'ok'}`}><span className="dot"></span>{alertCount} alerts</span>
            </div>
            <div style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
              <Link href="/dashboard" className="btn" style={{ fontSize: 12 }}>Dashboard</Link>
              <Link href="/security" className="btn" style={{ fontSize: 12 }}>Security ops</Link>
            </div>
          </div>

          {/* Legend */}
          <div style={{ position: 'absolute', bottom: 14, left: 14, padding: '10px 12px', background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 10, backdropFilter: 'blur(10px)', display: 'flex', gap: 14, fontSize: 11 }}>
            {['🌡️ Temp', '💡 Lux', '🚶 Motion', '📷 Camera', '📡 Wi-Fi AP', '🔌 Power'].map(it => (
              <div key={it} style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--text-2)' }}>{it}</div>
            ))}
          </div>
        </div>
      </section>

      {/* Device drawer */}
      {selectedDevice && (
        <DeviceDrawer device={selectedDevice} onClose={() => setSelectedDevice(null)} />
      )}
    </AppShell>
  );
}

export default function BuildingPage() {
  return (
    <Suspense fallback={<div style={{ display: 'grid', placeItems: 'center', height: '100vh' }}>Loading…</div>}>
      <BuildingInner />
    </Suspense>
  );
}
