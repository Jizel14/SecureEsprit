'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { MOCK, type Building } from '@/lib/mockData';

const Building3D = dynamic(
  () => import('@/components/Building3D').then(m => m.Building3D),
  {
    ssr: false,
    loading: () => (
      <div style={{
        position: 'absolute', inset: 0, display: 'grid', placeItems: 'center',
        background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.4), var(--bg-0))',
        borderRadius: 12,
      }}>
        <div className="mono" style={{ color: 'var(--text-2)' }}>Loading 3D building model…</div>
      </div>
    ),
  },
);

const ZONE_COLORS: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

function BuildingPageInner() {
  const searchParams = useSearchParams();
  const buildingId = searchParams.get('id') || 'A';
  const building: Building = MOCK.BUILDINGS.find(b => b.id === buildingId) || MOCK.BUILDINGS[0];
  const state = MOCK.buildingState[building.id];
  const zoneColor = ZONE_COLORS[building.zone] || '#94a3b8';

  const buildingDevices = useMemo(
    () => MOCK.DEVICES.filter(d => d.buildingId === building.id),
    [building.id],
  );

  const stats = useMemo(() => {
    const byType = buildingDevices.reduce<Record<string, number>>((acc, d) => {
      acc[d.type] = (acc[d.type] || 0) + 1;
      return acc;
    }, {});
    const online = buildingDevices.filter(d => d.status === 'online').length;
    const warning = buildingDevices.filter(d => d.status === 'warning').length;
    const offline = buildingDevices.filter(d => d.status === 'offline').length;
    return { byType, online, warning, offline };
  }, [buildingDevices]);

  return (
    <AppShell
      active="campus"
      crumbs={[
        { label: 'Campus 3D', href: '/campus' },
        { label: building.name },
      ]}
    >
      <div style={{
        height: 'calc(100vh - 56px)',
        display: 'grid',
        gridTemplateColumns: '1fr 360px',
        gap: 16,
        padding: 16,
      }}>
        {/* 3D scene */}
        <div style={{ position: 'relative', minWidth: 0 }}>
          <Building3D building={building} />
        </div>

        {/* Sidebar */}
        <div style={{
          display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto',
        }}>
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{
                width: 10, height: 10, borderRadius: '50%',
                background: state?.status === 'critical' ? '#ef4444' : state?.status === 'warning' ? '#fbbf24' : '#34d399',
                boxShadow: `0 0 8px ${state?.status === 'critical' ? '#ef4444' : state?.status === 'warning' ? '#fbbf24' : '#34d399'}`,
              }} />
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: '-0.01em' }}>{building.name}</h1>
            </div>
            <div className="muted" style={{ fontSize: 12, marginBottom: 14 }}>
              {(building.kind || 'academic').toUpperCase()} ·{' '}
              <span style={{ color: zoneColor }}>{MOCK.ZONES[building.zone]?.name}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
              <Stat label="Floors" value={building.floors} />
              <Stat label="Devices" value={state?.devices ?? 0} />
              <Stat label="EMF idx" value={state?.emf ?? 0} accent={state && state.emf > 60 ? '#ef4444' : state && state.emf > 45 ? '#fbbf24' : '#34d399'} />
              <Stat label="Energy" value={`${state?.kWh ?? 0} kWh`} />
              <Stat label="Occupancy" value={`${Math.round((state?.occ ?? 0) * 100)}%`} />
              <Stat label="Alerts" value={state?.alerts ?? 0} accent={state && state.alerts > 6 ? '#ef4444' : state && state.alerts > 2 ? '#fbbf24' : 'var(--text)'} />
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div className="label" style={{ marginBottom: 8 }}>Device status</div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Pill label="online" count={stats.online} color="#34d399" />
              <Pill label="warning" count={stats.warning} color="#fbbf24" />
              <Pill label="offline" count={stats.offline} color="#ef4444" />
            </div>
          </div>

          <div className="card" style={{ padding: 14 }}>
            <div className="label" style={{ marginBottom: 8 }}>By device type</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {Object.entries(stats.byType)
                .sort(([, a], [, b]) => b - a)
                .map(([type, count]) => {
                  const dt = MOCK.DEVICE_TYPES.find(t => t.type === type);
                  const colorMap: Record<string, string> = {
                    cam: '#ef4444', ap: '#22d3ee', temp: '#fbbf24',
                    motion: '#a78bfa', lux: '#fde68a', meter: '#10b981',
                  };
                  return (
                    <div
                      key={type}
                      style={{
                        display: 'grid', gridTemplateColumns: 'auto 1fr auto',
                        gap: 10, alignItems: 'center', padding: '6px 8px',
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid var(--line)', borderRadius: 8,
                        fontSize: 12,
                      }}
                    >
                      <span style={{
                        width: 10, height: 10, borderRadius: '50%',
                        background: colorMap[type] || '#94a3b8',
                        boxShadow: `0 0 6px ${colorMap[type] || '#94a3b8'}`,
                      }} />
                      <span>{dt?.name || type}</span>
                      <span className="mono" style={{ color: 'var(--text-2)' }}>{count}</span>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="card" style={{ padding: 14, fontSize: 12, color: 'var(--text-2)' }}>
            <div className="label" style={{ marginBottom: 6 }}>What you&apos;re seeing</div>
            <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
              <li>Each floor is a translucent slab. Click it to focus.</li>
              <li>Cameras have a yellow vision cone.</li>
              <li>APs broadcast a Wi-Fi coverage dome.</li>
              <li>Sensors emit colored ripples on each report.</li>
              <li>Emerald packets flow from devices → switch → router.</li>
              <li>The cyan beam at the top is the backbone uplink to the campus core.</li>
            </ul>
          </div>

          <Link
            href="/campus"
            className="btn"
            style={{ justifyContent: 'center', fontSize: 12 }}
          >
            ← Back to campus
          </Link>
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value, accent }: { label: string; value: string | number; accent?: string }) {
  return (
    <div style={{ padding: '8px 10px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--line)', borderRadius: 8 }}>
      <div className="label" style={{ fontSize: 9 }}>{label}</div>
      <div className="mono" style={{ fontSize: 16, fontWeight: 600, color: accent || 'var(--text)' }}>{value}</div>
    </div>
  );
}

function Pill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div style={{
      flex: 1, textAlign: 'center', padding: '8px 6px',
      background: `${color}1a`,
      border: `1px solid ${color}40`,
      borderRadius: 8,
    }}>
      <div className="mono" style={{ fontSize: 18, fontWeight: 600, color }}>{count}</div>
      <div style={{ fontSize: 10, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{label}</div>
    </div>
  );
}

export default function BuildingPage() {
  return (
    <Suspense fallback={<div />}>
      <BuildingPageInner />
    </Suspense>
  );
}
