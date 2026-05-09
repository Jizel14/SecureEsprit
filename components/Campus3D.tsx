'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, RoundedBox } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';
import { MOCK, type Building, type BuildingKind } from '@/lib/mockData';

const ZONE_COLOR: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

const SKY_PRESETS = {
  day: { top: '#1e3a8a', bottom: '#0ea5e9', sun: '#fde68a', fog: 90 },
  dusk: { top: '#4c1d95', bottom: '#f472b6', sun: '#fda4af', fog: 80 },
  night: { top: '#020617', bottom: '#1e293b', sun: '#cbd5e1', fog: 60 },
};

interface Campus3DProps {
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  zoneFilter?: string;
  sky?: 'day' | 'dusk' | 'night';
}

// ────────────────────────────────────────────────────────────────────────────
// Building components
// ────────────────────────────────────────────────────────────────────────────

function AcademicBlock({ building, color, hovered, selected }: BuildingProps) {
  const [w, d] = building.footprint;
  const h = building.floors * 1.2;
  return (
    <group>
      {/* base / lobby */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[w + 1, 0.1, d + 1]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* main body */}
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered || selected ? color : '#000000'}
          emissiveIntensity={selected ? 0.4 : hovered ? 0.2 : 0}
          metalness={0.2}
          roughness={0.55}
        />
      </mesh>
      {/* roof */}
      <mesh position={[0, h + 0.15, 0]} castShadow>
        <boxGeometry args={[w + 0.4, 0.3, d + 0.4]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* window strips */}
      {Array.from({ length: building.floors }).map((_, i) => (
        <mesh key={i} position={[0, 0.6 + i * 1.2, d / 2 + 0.01]}>
          <planeGeometry args={[w * 0.85, 0.45]} />
          <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {Array.from({ length: building.floors }).map((_, i) => (
        <mesh key={`b${i}`} position={[0, 0.6 + i * 1.2, -d / 2 - 0.01]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[w * 0.85, 0.45]} />
          <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.4} />
        </mesh>
      ))}
      {/* entrance */}
      <mesh position={[0, 0.4, d / 2 + 0.4]}>
        <boxGeometry args={[2, 0.8, 0.4]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

function AdminBlock(props: BuildingProps) {
  const { building, color, hovered, selected } = props;
  const [w, d] = building.footprint;
  const h = building.floors * 1.5;
  return (
    <group>
      {/* plaza */}
      <mesh position={[0, 0.02, d / 2 + 2]} receiveShadow>
        <cylinderGeometry args={[2.5, 2.5, 0.04, 24]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      {/* main glass tower */}
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered || selected ? color : '#000000'}
          emissiveIntensity={selected ? 0.45 : hovered ? 0.22 : 0.05}
          metalness={0.6}
          roughness={0.25}
        />
      </mesh>
      {/* glass facade */}
      <mesh position={[0, h / 2, d / 2 + 0.01]}>
        <planeGeometry args={[w * 0.9, h * 0.9]} />
        <meshStandardMaterial color="#67e8f9" emissive="#22d3ee" emissiveIntensity={0.18} transparent opacity={0.7} />
      </mesh>
      {/* roof crown */}
      <mesh position={[0, h + 0.3, 0]} castShadow>
        <boxGeometry args={[w * 0.85, 0.6, d * 0.85]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* antenna */}
      <mesh position={[0, h + 1.2, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.6, 8]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      {/* steps to plaza */}
      <mesh position={[0, 0.1, d / 2 + 0.6]}>
        <boxGeometry args={[3, 0.2, 0.6]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

function TeachingBlock(props: BuildingProps) {
  const { building, color, hovered, selected } = props;
  const [w, d] = building.footprint;
  const h = building.floors * 1.3;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered || selected ? color : '#000000'}
          emissiveIntensity={selected ? 0.4 : hovered ? 0.2 : 0}
          metalness={0.15}
          roughness={0.6}
        />
      </mesh>
      {/* sloped roof */}
      <mesh position={[0, h + 0.4, 0]} castShadow>
        <boxGeometry args={[w + 0.4, 0.8, d + 0.4]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      {/* row of windows */}
      {Array.from({ length: building.floors }).map((_, f) => (
        <group key={f}>
          {Array.from({ length: 4 }).map((_, i) => (
            <mesh key={i} position={[-w / 2 + 1.5 + i * (w - 3) / 3, 0.7 + f * 1.3, d / 2 + 0.01]}>
              <planeGeometry args={[1.4, 0.6]} />
              <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* doors */}
      <mesh position={[0, 0.5, d / 2 + 0.05]}>
        <planeGeometry args={[1.4, 1]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

function StudentBlock(props: BuildingProps) {
  const { building, color, hovered, selected } = props;
  const [w, d] = building.footprint;
  const h = building.floors * 1.4;
  return (
    <group>
      {/* open ground floor pillars */}
      <mesh position={[-w / 2 + 0.5, 0.5, -d / 2 + 0.5]}>
        <boxGeometry args={[0.4, 1, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[w / 2 - 0.5, 0.5, -d / 2 + 0.5]}>
        <boxGeometry args={[0.4, 1, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[-w / 2 + 0.5, 0.5, d / 2 - 0.5]}>
        <boxGeometry args={[0.4, 1, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[w / 2 - 0.5, 0.5, d / 2 - 0.5]}>
        <boxGeometry args={[0.4, 1, 0.4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* upper body (lifted) */}
      <mesh castShadow receiveShadow position={[0, 1 + (h - 1) / 2, 0]}>
        <boxGeometry args={[w, h - 1, d]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered || selected ? color : '#000000'}
          emissiveIntensity={selected ? 0.35 : hovered ? 0.18 : 0}
          metalness={0.2}
          roughness={0.5}
        />
      </mesh>
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[w + 0.3, 0.3, d + 0.3]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* window strip */}
      {Array.from({ length: building.floors - 1 }).map((_, f) => (
        <mesh key={f} position={[0, 1.6 + f * 1.4, d / 2 + 0.01]}>
          <planeGeometry args={[w * 0.85, 0.5]} />
          <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Stadium(props: BuildingProps) {
  const { building, hovered, selected } = props;
  const [w, d] = building.footprint;
  const ringRef = useRef<THREE.Mesh>(null);

  return (
    <group>
      {/* field (oval) */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[0, w / 2, 32]} />
        <meshStandardMaterial color="#15803d" />
      </mesh>
      {/* inner pitch lines */}
      <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[w * 0.3 - 0.05, w * 0.3, 64]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[w / 2 - 0.1, w / 2 - 0.05, 64]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* center spot */}
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.4, 24]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* outer bleachers as a thick ring */}
      <mesh ref={ringRef} position={[0, 0.6, 0]} castShadow>
        <torusGeometry args={[w / 2 + 1, 1, 16, 48]} />
        <meshStandardMaterial
          color="#cbd5e1"
          emissive={hovered || selected ? '#22d3ee' : '#000000'}
          emissiveIntensity={selected ? 0.3 : hovered ? 0.15 : 0}
        />
      </mesh>
      {/* stadium roof rim */}
      <mesh position={[0, 1.6, 0]}>
        <torusGeometry args={[w / 2 + 1.2, 0.3, 12, 48]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* floodlights (4) */}
      {[0, Math.PI / 2, Math.PI, 3 * Math.PI / 2].map((a, i) => (
        <group key={i} position={[Math.cos(a) * (w / 2 + 1.6), 0, Math.sin(a) * (w / 2 + 1.6)]}>
          <mesh position={[0, 1.5, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 3, 8]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <boxGeometry args={[0.5, 0.3, 0.3]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={0.9} />
          </mesh>
          <pointLight position={[0, 3, 0]} intensity={0.8} distance={20} color="#fef3c7" castShadow={false} />
        </group>
      ))}
    </group>
  );
}

function ParkingLot(props: BuildingProps) {
  const { building, hovered, selected } = props;
  const [w, d] = building.footprint;
  const cols = 6;
  const rows = 3;
  const cellW = w / cols;
  const cellD = d / rows;

  // car colors deterministic per slot
  const carColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a78bfa', '#ec4899', '#94a3b8', '#1e293b'];

  return (
    <group>
      {/* asphalt */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[w, 0.04, d]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={hovered || selected ? '#22d3ee' : '#000000'}
          emissiveIntensity={selected ? 0.15 : hovered ? 0.08 : 0}
        />
      </mesh>
      {/* parking lines */}
      {Array.from({ length: cols + 1 }).map((_, i) => (
        <mesh key={`l${i}`} position={[-w / 2 + i * cellW, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.06, d * 0.8]} />
          <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.3} />
        </mesh>
      ))}
      {/* parked cars */}
      {Array.from({ length: cols }).flatMap((_, c) =>
        Array.from({ length: rows }).map((_, r) => {
          const skip = (c * 7 + r * 13) % 5 === 0; // some empty spaces
          if (skip) return null;
          const x = -w / 2 + cellW / 2 + c * cellW;
          const z = -d / 2 + cellD / 2 + r * cellD;
          const colorIdx = (c * 3 + r * 5) % carColors.length;
          return (
            <group key={`car-${c}-${r}`} position={[x, 0, z]}>
              {/* car body */}
              <mesh position={[0, 0.25, 0]} castShadow>
                <boxGeometry args={[cellW * 0.7, 0.4, cellD * 0.55]} />
                <meshStandardMaterial color={carColors[colorIdx]} metalness={0.6} roughness={0.4} />
              </mesh>
              {/* car roof */}
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[cellW * 0.5, 0.25, cellD * 0.4]} />
                <meshStandardMaterial color={carColors[colorIdx]} metalness={0.6} roughness={0.4} />
              </mesh>
              {/* windshield */}
              <mesh position={[0, 0.55, 0]}>
                <boxGeometry args={[cellW * 0.51, 0.22, cellD * 0.41]} />
                <meshStandardMaterial color="#0ea5e9" metalness={0.9} roughness={0.1} transparent opacity={0.5} />
              </mesh>
            </group>
          );
        }).filter(Boolean)
      )}
      {/* RFID gate */}
      <group position={[w / 2 + 0.5, 0, d / 2 - 1]}>
        <mesh position={[0, 1, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 2, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <mesh position={[-0.6, 1, 0]} rotation={[0, 0, 0.3]}>
          <boxGeometry args={[1.2, 0.1, 0.1]} />
          <meshStandardMaterial color="#fb7185" emissive="#ef4444" emissiveIntensity={0.4} />
        </mesh>
      </group>
    </group>
  );
}

function DataCenter(props: BuildingProps) {
  const { building, color, hovered, selected } = props;
  const [w, d] = building.footprint;
  const h = building.floors * 1.0;
  return (
    <group>
      <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          emissive={hovered || selected ? color : '#000000'}
          emissiveIntensity={selected ? 0.4 : hovered ? 0.2 : 0}
          metalness={0.4}
          roughness={0.6}
        />
      </mesh>
      <mesh position={[0, h + 0.05, 0]}>
        <boxGeometry args={[w, 0.1, d]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* rooftop AC units */}
      {[
        [-w / 4, -d / 4],
        [w / 4, -d / 4],
        [-w / 4, d / 4],
        [w / 4, d / 4],
      ].map(([x, z], i) => (
        <group key={i} position={[x, h + 0.4, z]}>
          <mesh>
            <boxGeometry args={[1.2, 0.6, 1.2]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.4, 0.05, 8, 16]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
        </group>
      ))}
      {/* server rack vents (red blinking light) */}
      <BlinkingLight position={[0, h * 0.6, d / 2 + 0.01]} />
      {/* ID strip */}
      <mesh position={[0, h * 0.3, d / 2 + 0.01]}>
        <planeGeometry args={[w * 0.9, 0.4]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function BlinkingLight({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime();
      const m = ref.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.3 + 0.7 * Math.abs(Math.sin(t * 2));
    }
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.12, 12, 12]} />
      <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
    </mesh>
  );
}

interface BuildingProps {
  building: Building;
  color: string;
  hovered: boolean;
  selected: boolean;
}

function pickComponent(kind?: BuildingKind): React.FC<BuildingProps> {
  switch (kind) {
    case 'admin': return AdminBlock;
    case 'teaching': return TeachingBlock;
    case 'student': return StudentBlock;
    case 'stadium': return Stadium;
    case 'parking': return ParkingLot;
    case 'datacenter': return DataCenter;
    case 'academic':
    default:
      return AcademicBlock;
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Wrapped building with click + hover
// ────────────────────────────────────────────────────────────────────────────

function BuildingNode({
  building,
  selectedId,
  onSelect,
}: {
  building: Building;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const isSelected = selectedId === building.id;
  const Comp = pickComponent(building.kind);
  const color = ZONE_COLOR[building.zone] || '#94a3b8';

  return (
    <group
      position={[building.pos[0], 0, building.pos[1]]}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      onClick={(e) => { e.stopPropagation(); onSelect?.(building.id); }}
    >
      <Comp building={building} color={color} hovered={hovered} selected={isSelected} />
      {/* Status pulse on top */}
      <PulseOrb building={building} hovered={hovered} />
      {/* Label on hover/select */}
      {(hovered || isSelected) && (
        <Html position={[0, building.floors * 1.5 + 2, 0]} center distanceFactor={28} occlude>
          <div
            style={{
              background: 'rgba(15,23,42,0.92)',
              border: '1px solid var(--line)',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 11,
              color: 'var(--text)',
              fontFamily: 'var(--font-jbmono), monospace',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              boxShadow: '0 8px 24px -8px rgba(0,0,0,0.6)',
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 12 }}>{building.name}</div>
            <div style={{ color: 'var(--text-3)', fontSize: 10 }}>
              {(building.kind || 'academic').toUpperCase()} · {building.floors} floor{building.floors > 1 ? 's' : ''}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function PulseOrb({ building, hovered }: { building: Building; hovered: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const sev = MOCK.buildingState[building.id]?.status || 'ok';
  const c = sev === 'critical' ? '#ef4444' : sev === 'warning' ? '#fbbf24' : '#34d399';
  const h = building.floors * 1.5 + 0.6;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ref.current) {
      const m = ref.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.5 + 0.5 * Math.abs(Math.sin(t * 1.6));
    }
    if (ringRef.current) {
      const s = 1 + ((t * 0.6) % 1) * 1.6;
      ringRef.current.scale.setScalar(s);
      const m = ringRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = (1 - ((t * 0.6) % 1)) * 0.6;
    }
  });

  return (
    <group position={[0, h, 0]}>
      <mesh ref={ref}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8} />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.25, 0.32, 32]} />
        <meshBasicMaterial color={c} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Live entities: walking people, driving cars, AP wifi, sensor pulses
// ────────────────────────────────────────────────────────────────────────────

function WalkingPerson({ start, end, speed, color }: { start: [number, number]; end: [number, number]; speed: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const phaseRef = useRef(Math.random());
  useFrame(() => {
    if (!ref.current) return;
    phaseRef.current += speed;
    const tNorm = (Math.sin(phaseRef.current) + 1) / 2;
    const x = start[0] + (end[0] - start[0]) * tNorm;
    const z = start[1] + (end[1] - start[1]) * tNorm;
    ref.current.position.set(x, 0.5, z);
    // bob
    ref.current.position.y = 0.5 + Math.abs(Math.sin(phaseRef.current * 8)) * 0.1;
  });
  return (
    <group ref={ref}>
      <mesh>
        <capsuleGeometry args={[0.18, 0.7, 4, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.16, 12, 12]} />
        <meshStandardMaterial color="#fde68a" />
      </mesh>
    </group>
  );
}

function DrivingCar({ path, speed, color }: { path: [number, number][]; speed: number; color: string }) {
  const ref = useRef<THREE.Group>(null);
  const tRef = useRef(Math.random());
  useFrame(() => {
    if (!ref.current) return;
    tRef.current += speed;
    const total = path.length;
    const idx = (Math.floor(tRef.current) % total);
    const next = (idx + 1) % total;
    const f = tRef.current - Math.floor(tRef.current);
    const x = path[idx][0] + (path[next][0] - path[idx][0]) * f;
    const z = path[idx][1] + (path[next][1] - path[idx][1]) * f;
    const angle = Math.atan2(path[next][0] - path[idx][0], path[next][1] - path[idx][1]);
    ref.current.position.set(x, 0.25, z);
    ref.current.rotation.y = angle;
  });
  return (
    <group ref={ref}>
      <mesh castShadow>
        <boxGeometry args={[1, 0.45, 1.8]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.35, 0.05]}>
        <boxGeometry args={[0.7, 0.32, 0.9]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.8} roughness={0.2} transparent opacity={0.6} />
      </mesh>
      {/* headlights */}
      <mesh position={[-0.3, 0, 0.95]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef9c3" emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0.3, 0, 0.95]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fef9c3" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

function WifiAP({ position }: { position: [number, number, number] }) {
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    [r1, r2].forEach((ref, i) => {
      if (!ref.current) return;
      const phase = (t * 0.5 + i * 0.5) % 1;
      const s = 0.5 + phase * 4;
      ref.current.scale.setScalar(s);
      const m = ref.current.material as THREE.MeshBasicMaterial;
      m.opacity = (1 - phase) * 0.5;
    });
  });
  return (
    <group position={position}>
      {/* AP body */}
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.5} />
      </mesh>
      <mesh ref={r1} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={r2} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function CameraPulse({ position }: { position: [number, number, number] }) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const t = clock.getElapsedTime();
    const phase = (t * 0.7) % 1;
    const s = 0.3 + phase * 2;
    ringRef.current.scale.setScalar(s);
    (ringRef.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.7;
  });
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.18, 0.12, 0.25]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.6} />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.36, 24]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Trees, paths, ground
// ────────────────────────────────────────────────────────────────────────────

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1.2, 8]} />
        <meshStandardMaterial color="#78350f" />
      </mesh>
      <mesh position={[0, 1.7, 0]} castShadow>
        <coneGeometry args={[0.7, 1.6, 8]} />
        <meshStandardMaterial color="#16a34a" />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow>
        <coneGeometry args={[0.5, 1, 8]} />
        <meshStandardMaterial color="#22c55e" />
      </mesh>
    </group>
  );
}

function Ground() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#0b1322" roughness={0.95} />
      </mesh>
      {/* grid lines */}
      <gridHelper args={[200, 40, '#1e293b', '#0f172a']} position={[0, 0.01, 0]} />
      {/* central plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[8, 48]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Camera fly-in controller
// ────────────────────────────────────────────────────────────────────────────

function CameraController({
  flyToTarget,
  onArrived,
}: {
  flyToTarget: { x: number; z: number; floors: number } | null;
  onArrived?: () => void;
}) {
  const { camera } = useThree();
  const startRef = useRef<{ pos: THREE.Vector3; look: THREE.Vector3; t: number } | null>(null);

  useFrame((_, delta) => {
    if (!flyToTarget) return;
    if (!startRef.current) {
      startRef.current = {
        pos: camera.position.clone(),
        look: new THREE.Vector3(0, 0, 0),
        t: 0,
      };
    }
    const s = startRef.current;
    s.t = Math.min(1, s.t + delta * 0.7);
    const e = 1 - Math.pow(1 - s.t, 3); // ease-out cubic
    const targetPos = new THREE.Vector3(flyToTarget.x + 6, flyToTarget.floors * 1.5 + 5, flyToTarget.z + 6);
    const targetLook = new THREE.Vector3(flyToTarget.x, flyToTarget.floors * 0.8, flyToTarget.z);
    camera.position.lerpVectors(s.pos, targetPos, e);
    camera.lookAt(targetLook);
    if (s.t >= 1 && onArrived) {
      onArrived();
      startRef.current = null;
    }
  });
  return null;
}

// ────────────────────────────────────────────────────────────────────────────
// Main scene
// ────────────────────────────────────────────────────────────────────────────

function Scene({
  selectedId,
  onSelect,
  zoneFilter,
  flyToTarget,
  onArrived,
}: Campus3DProps & { flyToTarget: { x: number; z: number; floors: number } | null; onArrived?: () => void }) {
  const buildings = useMemo(() => {
    return MOCK.BUILDINGS.filter(b => !zoneFilter || zoneFilter === 'all' || b.zone === zoneFilter);
  }, [zoneFilter]);

  // Random trees scattered around
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 26; i++) {
      const angle = (i / 26) * Math.PI * 2;
      const r = 50 + (i % 3) * 8;
      const x = Math.cos(angle) * r + (i % 2 === 0 ? 4 : -4);
      const z = Math.sin(angle) * r + (i % 3 === 0 ? 4 : -4);
      out.push([x, 0, z]);
    }
    return out;
  }, []);

  // People paths (between random building pairs)
  const peoplePaths = useMemo(() => {
    return [
      { start: [-25, 18] as [number, number], end: [-25, -10] as [number, number], speed: 0.004, color: '#3b82f6' },
      { start: [-8, 22] as [number, number], end: [10, 22] as [number, number], speed: 0.0035, color: '#10b981' },
      { start: [12, 0] as [number, number], end: [28, 0] as [number, number], speed: 0.0045, color: '#f59e0b' },
      { start: [0, 0] as [number, number], end: [10, -25] as [number, number], speed: 0.003, color: '#a78bfa' },
      { start: [-30, 30] as [number, number], end: [-15, 20] as [number, number], speed: 0.005, color: '#22d3ee' },
      { start: [30, 30] as [number, number], end: [10, 20] as [number, number], speed: 0.0042, color: '#ec4899' },
    ];
  }, []);

  // Car paths to/from parking
  const carPaths = useMemo(() => {
    return [
      {
        path: [
          [-30, 30] as [number, number],
          [-20, 30] as [number, number],
          [-10, 25] as [number, number],
          [0, 18] as [number, number],
          [10, 18] as [number, number],
          [20, 25] as [number, number],
          [-20, 30] as [number, number],
        ],
        speed: 0.005,
        color: '#ef4444',
      },
      {
        path: [
          [-30, 30] as [number, number],
          [-30, 10] as [number, number],
          [-25, 0] as [number, number],
          [-30, -10] as [number, number],
          [-30, 30] as [number, number],
        ],
        speed: 0.004,
        color: '#3b82f6',
      },
      {
        path: [
          [38, -26] as [number, number],
          [28, -10] as [number, number],
          [12, 0] as [number, number],
          [28, 0] as [number, number],
          [38, -26] as [number, number],
        ],
        speed: 0.0035,
        color: '#94a3b8',
      },
    ];
  }, []);

  // Wifi APs scattered on top of buildings
  const wifiAPs = useMemo<[number, number, number][]>(() => {
    return [
      [-30, 4, 18],
      [-30, 4, 2],
      [10, 4, 20],
      [12, 4, 2],
      [28, 4, 2],
      [-8, 3, 26],
      [-8, 6, -28],
    ];
  }, []);

  // Cameras
  const cameras = useMemo<[number, number, number][]>(() => {
    return [
      [-23, 5, 18],
      [-23, 5, 2],
      [3, 5, 20],
      [-13, 4, -22],
      [16, 6, -28], // stadium
      [-20, 1.5, 30], // parking
      [24, 4, 30], // datacenter
    ];
  }, []);

  return (
    <>
      <CameraController flyToTarget={flyToTarget} onArrived={onArrived} />
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[40, 60, 30]}
        intensity={1.0}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <hemisphereLight args={['#67e8f9', '#0f172a', 0.4]} />
      <fog attach="fog" args={['#0b1322', 50, 140]} />

      <Ground />

      {buildings.map(b => (
        <BuildingNode
          key={b.id}
          building={b}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}

      {trees.map((p, i) => <Tree key={i} position={p} />)}

      {peoplePaths.map((p, i) => (
        <WalkingPerson key={`person-${i}`} {...p} />
      ))}

      {carPaths.map((p, i) => (
        <DrivingCar key={`car-${i}`} {...p} />
      ))}

      {wifiAPs.map((p, i) => <WifiAP key={`ap-${i}`} position={p} />)}

      {cameras.map((p, i) => <CameraPulse key={`cam-${i}`} position={p} />)}

      <OrbitControls
        target={[0, 0, 0]}
        maxPolarAngle={Math.PI / 2 - 0.1}
        minDistance={20}
        maxDistance={130}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Top-level export
// ────────────────────────────────────────────────────────────────────────────

export interface Campus3DPublicProps {
  zoneFilter?: string;
  sky?: 'day' | 'dusk' | 'night';
  onSelect?: (b: Building | null) => void;
}

export function Campus3D({ zoneFilter, sky = 'dusk', onSelect }: Campus3DPublicProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flyTarget, setFlyTarget] = useState<{ x: number; z: number; floors: number } | null>(null);
  const [navigating, setNavigating] = useState(false);

  const skyConf = SKY_PRESETS[sky];

  const handleSelect = (id: string | null) => {
    setSelectedId(id);
    if (!id) { onSelect?.(null); return; }
    const b = MOCK.BUILDINGS.find(x => x.id === id);
    if (b) {
      onSelect?.(b);
      setFlyTarget({ x: b.pos[0], z: b.pos[1], floors: b.floors });
    }
  };

  const handleArrived = () => {
    if (selectedId && !navigating) {
      setNavigating(true);
      setTimeout(() => {
        router.push(`/building?id=${encodeURIComponent(selectedId)}`);
      }, 220);
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: `linear-gradient(180deg, ${skyConf.top}, ${skyConf.bottom})`,
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      <Canvas
        shadows
        camera={{ position: [60, 50, 60], fov: 45 }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={null}>
          <Scene
            selectedId={selectedId}
            onSelect={handleSelect}
            zoneFilter={zoneFilter}
            flyToTarget={flyTarget}
            onArrived={handleArrived}
          />
        </Suspense>
      </Canvas>

      {/* Fade-out overlay during navigation */}
      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: '#020617',
          opacity: navigating ? 1 : 0,
          transition: 'opacity 220ms ease-in',
        }}
      />

      {/* Sun glow accent */}
      <div
        style={{
          position: 'absolute',
          top: 30,
          right: 50,
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${skyConf.sun} 0%, transparent 70%)`,
          pointerEvents: 'none',
          filter: 'blur(8px)',
        }}
      />
    </div>
  );
}
