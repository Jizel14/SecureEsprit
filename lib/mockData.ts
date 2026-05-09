// ESPRIT Secure & Green Campus — mock data (TypeScript port of mockData.js)
// Uses deterministic seeded RNG so SSR matches CSR

export interface Zone {
  id: string;
  name: string;
  color: string;
}

export type BuildingKind = 'academic' | 'admin' | 'teaching' | 'student' | 'parking' | 'stadium' | 'datacenter';

export interface Building {
  id: string;
  name: string;
  zone: string;
  floors: number;
  footprint: [number, number];
  pos: [number, number];
  kind?: BuildingKind;
}

export interface Floor {
  id: string;
  buildingId: string;
  floorNumber: number;
}

export interface Room {
  id: string;
  floorId: string;
  buildingId: string;
  name: string;
  type: string;
  devices: string[];
}

export interface Device {
  id: string;
  type: string;
  typeIcon: string;
  typeName: string;
  unit: string;
  name: string;
  ip: string;
  mac: string;
  vlan: number;
  status: 'online' | 'warning' | 'offline';
  lastSeen: string;
  readings: number[];
  roomId: string;
  floorId: string;
  buildingId: string;
  range: [number, number];
}

export interface SecurityEvent {
  id: string;
  ts: number;
  severity: 'critical' | 'warning' | 'info' | 'ok';
  zone: string;
  building: string;
  type: string;
  message: string;
}

export interface EnergyPoint {
  zone: string;
  ts: number;
  kWh: number;
}

export interface EmfPoint {
  zone: string;
  ts: number;
  indexValue: number;
  apPowerDbm: number;
}

export interface BandwidthPoint {
  ts: number;
  mbps: number;
}

export interface BuildingState {
  devices: number;
  alerts: number;
  emf: number;
  kWh: number;
  occ: number;
  status: 'critical' | 'warning' | 'ok';
}

export interface DeviceType {
  type: string;
  icon: string;
  name: string;
  unit: string;
  range: [number, number];
}

export interface MockData {
  ZONES: Record<string, Zone>;
  BUILDINGS: Building[];
  FLOORS: Floor[];
  ROOMS: Room[];
  DEVICES: Device[];
  DEVICE_TYPES: DeviceType[];
  SECURITY_EVENTS: SecurityEvent[];
  energyByZone: Record<string, EnergyPoint[]>;
  emfByZone: Record<string, EmfPoint[]>;
  bandwidthByZone: Record<string, BandwidthPoint[]>;
  buildingState: Record<string, BuildingState>;
  now: number;
}

function rng(seed: number) {
  let s = (seed | 0) || 1;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function buildMockData(): MockData {
  const ZONES: Record<string, Zone> = {
    academic:    { id: 'academic',    name: 'Academic Pole',      color: '#60a5fa' },
    admin:       { id: 'admin',       name: 'Administrative',     color: '#a78bfa' },
    teaching:    { id: 'teaching',    name: 'Teaching Pole',      color: '#2dd4bf' },
    independent: { id: 'independent', name: 'Independent Blocks', color: '#f59e0b' },
    mixed:       { id: 'mixed',       name: 'Mixed Block',        color: '#fb7185' },
  };

  const BUILDINGS: Building[] = [
    { id: 'A',         name: 'Block A',     zone: 'academic',    kind: 'academic', floors: 4, footprint: [14, 10], pos: [-30,  18] },
    { id: 'B',         name: 'Block B',     zone: 'academic',    kind: 'academic', floors: 4, footprint: [14, 10], pos: [-30,   2] },
    { id: 'C',         name: 'Block C',     zone: 'academic',    kind: 'academic', floors: 4, footprint: [14, 10], pos: [-30, -14] },
    { id: 'Scolarite', name: 'Scolarité',   zone: 'academic',    kind: 'admin',    floors: 2, footprint: [12,  8], pos: [-12, -22] },
    { id: 'E',         name: 'Block E',     zone: 'admin',       kind: 'admin',    floors: 3, footprint: [16, 12], pos: [ 10,  20] },
    { id: 'I',         name: 'Block I',     zone: 'teaching',    kind: 'teaching', floors: 3, footprint: [14, 10], pos: [ 12,   2] },
    { id: 'J',         name: 'Block J',     zone: 'teaching',    kind: 'teaching', floors: 3, footprint: [14, 10], pos: [ 28,   2] },
    { id: 'K',         name: 'Block K',     zone: 'teaching',    kind: 'teaching', floors: 3, footprint: [14, 10], pos: [ 28, -14] },
    { id: 'H',         name: 'Block H',     zone: 'independent', kind: 'student',  floors: 2, footprint: [10,  8], pos: [ -8,  26] },
    { id: 'M',         name: 'Block M',     zone: 'independent', kind: 'student',  floors: 2, footprint: [10,  8], pos: [ 30,  22] },
    { id: 'G',         name: 'Block G',     zone: 'independent', kind: 'student',  floors: 2, footprint: [10,  8], pos: [ 38, -26] },
    { id: 'D',         name: 'Block D',     zone: 'mixed',       kind: 'student',  floors: 4, footprint: [16, 12], pos: [ -8, -28] },
    { id: 'Stadium',   name: 'Stadium',     zone: 'independent', kind: 'stadium',  floors: 1, footprint: [22, 16], pos: [  8,  -28] },
    { id: 'Parking',   name: 'Parking Lot', zone: 'mixed',       kind: 'parking',  floors: 1, footprint: [20, 12], pos: [-30,  30] },
    { id: 'DC',        name: 'Data Center', zone: 'admin',       kind: 'datacenter', floors: 2, footprint: [12, 10], pos: [ 30,  30] },
  ];

  const ROOM_TYPES = ['Classroom', 'Lab', 'Office', 'Amphi', 'Lounge', 'Restaurant', 'Server Room', 'Storage', 'Open Hall'];

  const DEVICE_TYPES: DeviceType[] = [
    { type: 'temp',   icon: '🌡️', name: 'Temp Sensor',  unit: '°C',   range: [19, 28] },
    { type: 'lux',    icon: '💡', name: 'Lux Sensor',   unit: 'lx',   range: [120, 720] },
    { type: 'motion', icon: '🚶', name: 'Motion',       unit: 'evt',  range: [0, 12] },
    { type: 'cam',    icon: '📷', name: 'IP Camera',    unit: 'fps',  range: [24, 30] },
    { type: 'ap',     icon: '📡', name: 'Wi-Fi AP',     unit: 'Mbps', range: [40, 400] },
    { type: 'meter',  icon: '🔌', name: 'Power Meter',  unit: 'kW',   range: [0.4, 6.5] },
  ];

  const r = rng(42);

  function pick<T>(arr: T[]): T { return arr[Math.floor(r() * arr.length)]; }
  function between(lo: number, hi: number): number { return lo + r() * (hi - lo); }
  function pad(n: number | string, w = 2): string { return String(n).padStart(w, '0'); }
  function mac(): string { return Array.from({ length: 6 }, () => pad(Math.floor(r() * 256).toString(16), 2)).join(':').toUpperCase(); }
  function ip(b: string): string { return `10.${10 + (b.charCodeAt(0) % 30)}.${Math.floor(r() * 240) + 1}.${Math.floor(r() * 240) + 1}`; }

  const FLOORS: Floor[] = [];
  const ROOMS: Room[] = [];
  const DEVICES: Device[] = [];

  BUILDINGS.forEach(b => {
    for (let f = 0; f < b.floors; f++) {
      const fid = `${b.id}-F${f}`;
      FLOORS.push({ id: fid, buildingId: b.id, floorNumber: f });
      const nRooms = 4 + Math.floor(r() * 3);
      for (let i = 0; i < nRooms; i++) {
        const rt = b.id === 'D' && f === 0 ? (i === 0 ? 'Restaurant' : pick(['Classroom', 'Open Hall'])) : pick(ROOM_TYPES);
        const rid = `${fid}-R${i}`;
        const room: Room = { id: rid, floorId: fid, buildingId: b.id, name: `${b.id}.${f}.${i + 1}`, type: rt, devices: [] };
        ROOMS.push(room);
        const nDev = 1 + Math.floor(r() * 3);
        for (let d = 0; d < nDev; d++) {
          const dt = pick(DEVICE_TYPES);
          const id = `${rid}-D${d}`;
          const status: 'online' | 'warning' | 'offline' = r() < 0.85 ? 'online' : (r() < 0.6 ? 'warning' : 'offline');
          const readings: number[] = [];
          let v = between(dt.range[0], dt.range[1]);
          for (let k = 0; k < 50; k++) {
            v += (r() - 0.5) * (dt.range[1] - dt.range[0]) * 0.06;
            v = Math.max(dt.range[0], Math.min(dt.range[1], v));
            readings.push(+v.toFixed(2));
          }
          const dev: Device = {
            id, type: dt.type, typeIcon: dt.icon, typeName: dt.name, unit: dt.unit,
            name: `${dt.name} ${b.id}.${f}.${i + 1}.${d + 1}`,
            ip: ip(b.id), mac: mac(), vlan: 100 + (b.id.charCodeAt(0) % 50),
            status, lastSeen: Math.floor(r() * 60) + 's ago',
            readings, roomId: rid, floorId: fid, buildingId: b.id,
            range: dt.range as [number, number],
          };
          DEVICES.push(dev);
          room.devices.push(id);
        }
      }
    }
  });

  // Security events (last 7 days) — use a fixed base "now" for determinism
  // We use a fixed seed-based timestamp offset instead of Date.now() for SSR safety
  const SEED_NOW = 1746748800000; // 2025-05-09T00:00:00Z (approx)
  const EVT_TYPES = ['Port Violation', 'ACL Drop', 'VPN Failure', 'Intrusion Attempt', 'Suspicious DHCP', 'Rogue AP', 'Failed Login', 'Cert Renewal', 'Policy Update'];
  const SECURITY_EVENTS: SecurityEvent[] = [];
  for (let i = 0; i < 60; i++) {
    const t = SEED_NOW - Math.floor(r() * 7 * 24 * 3600 * 1000);
    const sev: 'critical' | 'warning' | 'info' | 'ok' = r() < 0.12 ? 'critical' : r() < 0.4 ? 'warning' : r() < 0.8 ? 'info' : 'ok';
    const b = pick(BUILDINGS);
    const type = pick(EVT_TYPES);
    SECURITY_EVENTS.push({
      id: 'EV-' + (1000 + i),
      ts: t,
      severity: sev,
      zone: b.zone,
      building: b.id,
      type,
      message: `${type} detected on ${b.id} VLAN ${100 + (b.id.charCodeAt(0) % 50)}`,
    });
  }
  SECURITY_EVENTS.sort((a, b) => b.ts - a.ts);

  // 24h energy + emf per zone
  const energyByZone: Record<string, EnergyPoint[]> = {};
  const emfByZone: Record<string, EmfPoint[]> = {};
  Object.keys(ZONES).forEach(z => {
    const arrE: EnergyPoint[] = [], arrF: EmfPoint[] = [];
    let idx = between(28, 62), pwr = between(8, 18);
    for (let h = 0; h < 24; h++) {
      const dayCurve = 0.6 + 0.6 * Math.max(0, Math.sin(((h - 7) / 14) * Math.PI));
      const kwh = between(35, 110) * dayCurve;
      idx = Math.max(10, Math.min(95, idx + (r() - 0.5) * 8));
      arrE.push({ zone: z, ts: SEED_NOW - (23 - h) * 3600 * 1000, kWh: +kwh.toFixed(1) });
      arrF.push({ zone: z, ts: SEED_NOW - (23 - h) * 3600 * 1000, indexValue: +idx.toFixed(1), apPowerDbm: +pwr.toFixed(1) });
    }
    energyByZone[z] = arrE;
    emfByZone[z] = arrF;
  });

  // Bandwidth 24h stacked area per zone
  const bandwidthByZone: Record<string, BandwidthPoint[]> = {};
  Object.keys(ZONES).forEach(z => {
    const arr: BandwidthPoint[] = [];
    for (let h = 0; h < 24; h++) {
      const dayCurve = 0.4 + 0.7 * Math.max(0, Math.sin(((h - 8) / 13) * Math.PI));
      arr.push({ ts: SEED_NOW - (23 - h) * 3600 * 1000, mbps: +(between(80, 350) * dayCurve).toFixed(0) });
    }
    bandwidthByZone[z] = arr;
  });

  // Per-building current state
  const buildingState: Record<string, BuildingState> = {};
  BUILDINGS.forEach(b => {
    const devs = DEVICES.filter(d => d.buildingId === b.id);
    const alerts = devs.filter(d => d.status !== 'online').length;
    const emf = +(between(20, 90)).toFixed(1);
    const kWh = +(between(30, 180)).toFixed(0);
    const occ = +(between(0.2, 0.95)).toFixed(2);
    const status: 'critical' | 'warning' | 'ok' = alerts > 6 ? 'critical' : alerts > 2 ? 'warning' : 'ok';
    buildingState[b.id] = { devices: devs.length, alerts, emf, kWh, occ, status };
  });

  return {
    ZONES, BUILDINGS, FLOORS, ROOMS, DEVICES, DEVICE_TYPES,
    SECURITY_EVENTS,
    energyByZone, emfByZone, bandwidthByZone,
    buildingState,
    now: SEED_NOW,
  };
}

// Singleton — computed once at module load
export const MOCK: MockData = buildMockData();
