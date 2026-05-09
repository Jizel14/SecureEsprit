'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { Suspense, useMemo, useRef, useState, useEffect } from 'react';
import * as THREE from 'three';
import { MOCK, type Building, type Device, type Room } from '@/lib/mockData';

const ZONE_COLOR: Record<string, string> = {
  academic: '#60a5fa',
  admin: '#a78bfa',
  teaching: '#2dd4bf',
  independent: '#f59e0b',
  mixed: '#fb7185',
};

const DEV_COLOR: Record<string, string> = {
  temp: '#fbbf24',
  lux: '#fde68a',
  motion: '#a78bfa',
  cam: '#ef4444',
  ap: '#22d3ee',
  meter: '#10b981',
};

// ────────────────────────────────────────────────────────────────────────────
// Device 3D models
// ────────────────────────────────────────────────────────────────────────────

function CameraDevice({ position, color }: { position: [number, number, number]; color: string }) {
  const cone = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (cone.current) {
      const m = cone.current.material as THREE.MeshStandardMaterial;
      m.opacity = 0.18 + 0.06 * Math.sin(t * 1.4);
    }
    if (ring.current) {
      const phase = (t * 0.7) % 1;
      ring.current.scale.setScalar(0.3 + phase * 1.5);
      (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.5;
    }
  });
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.16, 0.12, 0.22]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.06, 12]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* vision cone */}
      <mesh ref={cone} position={[0, -0.4, 0.6]} rotation={[Math.PI / 2 - 0.3, 0, 0]}>
        <coneGeometry args={[0.5, 1.2, 24, 1, true]} />
        <meshStandardMaterial color="#fde68a" emissive="#fde68a" emissiveIntensity={0.3} transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      {/* status pulse */}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.22, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function APDevice({ position, color }: { position: [number, number, number]; color: string }) {
  const dome = useRef<THREE.Mesh>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (dome.current) {
      const m = dome.current.material as THREE.MeshStandardMaterial;
      m.opacity = 0.1 + 0.04 * Math.sin(t * 1.0);
    }
    [r1, r2].forEach((ref, i) => {
      if (!ref.current) return;
      const phase = (t * 0.5 + i * 0.5) % 1;
      ref.current.scale.setScalar(0.5 + phase * 3);
      (ref.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.5;
    });
  });
  return (
    <group position={position}>
      <mesh>
        <cylinderGeometry args={[0.18, 0.18, 0.08, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
      </mesh>
      {/* coverage dome */}
      <mesh ref={dome}>
        <sphereGeometry args={[2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.15} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* signal rings */}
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

function SensorDevice({ position, color, kind }: { position: [number, number, number]; color: string; kind: string }) {
  const ring = useRef<THREE.Mesh>(null);
  const pulseSpeed = kind === 'motion' ? 0.6 : kind === 'temp' ? 0.3 : 0.4;
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = clock.getElapsedTime();
    const phase = (t * pulseSpeed) % 1;
    ring.current.scale.setScalar(0.2 + phase * 2);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.7;
  });
  return (
    <group position={position}>
      <mesh>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.7} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.12, 0.16, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SwitchDevice({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.5, 0.18, 0.3]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* port LEDs */}
      {Array.from({ length: 8 }).map((_, i) => (
        <PortLED key={i} position={[-0.2 + i * 0.06, 0, 0.16]} index={i} />
      ))}
    </group>
  );
}

function PortLED({ position, index }: { position: [number, number, number]; index: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const m = ref.current.material as THREE.MeshStandardMaterial;
    m.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * (3 + index * 0.5) + index);
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.018, 6, 6]} />
      <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.7} />
    </mesh>
  );
}

function RouterDevice({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.6, 0.22, 0.4]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.13, 0]}>
        <boxGeometry args={[0.5, 0.04, 0.3]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.5} />
      </mesh>
      {/* antennas */}
      <mesh position={[-0.15, 0.4, -0.1]}>
        <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.15, 0.4, -0.1]}>
        <cylinderGeometry args={[0.02, 0.02, 0.45, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
    </group>
  );
}

function pickDevice3D(d: Device): React.FC<{ position: [number, number, number] }> {
  const c = DEV_COLOR[d.type] || '#94a3b8';
  if (d.type === 'cam') return ({ position }) => <CameraDevice position={position} color={c} />;
  if (d.type === 'ap') return ({ position }) => <APDevice position={position} color={c} />;
  return ({ position }) => <SensorDevice position={position} color={c} kind={d.type} />;
}

// ────────────────────────────────────────────────────────────────────────────
// Animated network packets along cables
// ────────────────────────────────────────────────────────────────────────────

function PacketStream({ from, to, color, count = 3, speed = 0.4 }: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  count?: number;
  speed?: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const phasesRef = useRef<number[]>(Array.from({ length: count }, (_, i) => i / count));

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    phasesRef.current = phasesRef.current.map(p => (p + delta * speed) % 1);
    groupRef.current.children.forEach((child, i) => {
      const p = phasesRef.current[i];
      child.position.set(
        from[0] + (to[0] - from[0]) * p,
        from[1] + (to[1] - from[1]) * p,
        from[2] + (to[2] - from[2]) * p,
      );
      const fade = Math.sin(p * Math.PI);
      ((child as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 0.4 + fade * 0.8;
    });
  });

  return (
    <>
      {/* Cable line */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array([...from, ...to]), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color={color} transparent opacity={0.25} />
      </line>
      {/* Packets */}
      <group ref={groupRef}>
        {Array.from({ length: count }).map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Floor with devices
// ────────────────────────────────────────────────────────────────────────────

function Floor({
  floorIdx,
  width,
  depth,
  yPos,
  devicesOnFloor,
  switchPos,
  isFocused,
  isDimmed,
  onClick,
}: {
  floorIdx: number;
  width: number;
  depth: number;
  yPos: number;
  devicesOnFloor: { device: Device; pos: [number, number, number] }[];
  switchPos: [number, number, number];
  isFocused: boolean;
  isDimmed: boolean;
  onClick?: () => void;
}) {
  const opacity = isDimmed ? 0.06 : isFocused ? 0.22 : 0.14;

  return (
    <group position={[0, yPos, 0]}>
      {/* Floor slab */}
      <mesh
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
      >
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial
          color={isFocused ? '#22d3ee' : '#67e8f9'}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          emissive={isFocused ? '#22d3ee' : '#000000'}
          emissiveIntensity={isFocused ? 0.15 : 0}
        />
      </mesh>
      {/* Floor edge outline */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(width, 0.05, depth)]} />
        <lineBasicMaterial color={isFocused ? '#22d3ee' : '#94a3b8'} transparent opacity={isDimmed ? 0.15 : 0.4} />
      </lineSegments>
      {/* Floor label */}
      <Html position={[-width / 2 - 1.2, 0, 0]} center distanceFactor={12}>
        <div style={{
          fontSize: 11, fontFamily: 'var(--font-jbmono), monospace',
          color: isFocused ? '#22d3ee' : isDimmed ? '#475569' : '#94a3b8',
          background: 'rgba(15,23,42,0.7)',
          padding: '2px 8px', borderRadius: 4,
          border: '1px solid rgba(255,255,255,0.06)',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}>
          F{floorIdx}
        </div>
      </Html>

      {/* Devices on this floor */}
      {!isDimmed && devicesOnFloor.map(({ device, pos }) => {
        const Comp = pickDevice3D(device);
        return (
          <group key={device.id}>
            <Comp position={pos} />
            {/* Cable to switch (data flow) */}
            {device.status === 'online' && (
              <PacketStream
                from={pos}
                to={switchPos}
                color={DEV_COLOR[device.type] || '#94a3b8'}
                count={2}
                speed={0.3 + Math.random() * 0.3}
              />
            )}
          </group>
        );
      })}

      {/* Switch on floor */}
      {!isDimmed && (
        <SwitchDevice position={switchPos} />
      )}
    </group>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Building shell (transparent glass)
// ────────────────────────────────────────────────────────────────────────────

function BuildingShell({ width, depth, height, color }: { width: number; depth: number; height: number; color: string }) {
  return (
    <group>
      {/* Glass walls — 4 sides */}
      {[
        { pos: [0, height / 2, depth / 2] as [number, number, number], rot: [0, 0, 0] as [number, number, number], w: width, h: height },
        { pos: [0, height / 2, -depth / 2] as [number, number, number], rot: [0, Math.PI, 0] as [number, number, number], w: width, h: height },
        { pos: [width / 2, height / 2, 0] as [number, number, number], rot: [0, Math.PI / 2, 0] as [number, number, number], w: depth, h: height },
        { pos: [-width / 2, height / 2, 0] as [number, number, number], rot: [0, -Math.PI / 2, 0] as [number, number, number], w: depth, h: height },
      ].map((wall, i) => (
        <mesh key={i} position={wall.pos} rotation={wall.rot}>
          <planeGeometry args={[wall.w, wall.h]} />
          <meshStandardMaterial
            color={color}
            transparent
            opacity={0.06}
            side={THREE.DoubleSide}
            depthWrite={false}
            emissive={color}
            emissiveIntensity={0.04}
          />
        </mesh>
      ))}

      {/* Edge frame */}
      <lineSegments position={[0, height / 2, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(width, height, depth)]} />
        <lineBasicMaterial color={color} transparent opacity={0.5} />
      </lineSegments>

      {/* Roof slab */}
      <mesh position={[0, height + 0.05, 0]}>
        <boxGeometry args={[width + 0.2, 0.1, depth + 0.2]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>

      {/* Ground slab */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[width + 1, 0.1, depth + 1]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Backbone uplink — animated stream from building roof to a "campus core"
// ────────────────────────────────────────────────────────────────────────────

function BackboneUplink({ height, color }: { height: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.position.y = height + 0.5 + ((t * 1.2) % 4);
    const m = ref.current.material as THREE.MeshStandardMaterial;
    const phase = ((t * 1.2) % 4) / 4;
    m.emissiveIntensity = 1 - phase;
  });
  return (
    <>
      {/* Beam line going up to "sky" */}
      <line>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[new Float32Array([0, height + 0.2, 0, 0, height + 4.5, 0]), 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={color} transparent opacity={0.4} />
      </line>
      <mesh ref={ref}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} />
      </mesh>
      {/* Cloud icon at top */}
      <Html position={[0, height + 5, 0]} center distanceFactor={14}>
        <div style={{
          fontSize: 10, fontFamily: 'var(--font-jbmono), monospace',
          color: '#22d3ee',
          background: 'rgba(15,23,42,0.85)',
          padding: '4px 8px', borderRadius: 6,
          border: '1px solid rgba(34,211,238,0.4)',
          whiteSpace: 'nowrap',
        }}>
          ↑ campus core
        </div>
      </Html>
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Scene
// ────────────────────────────────────────────────────────────────────────────

function Scene({
  building,
  focusedFloor,
  onFloorClick,
}: {
  building: Building;
  focusedFloor: number | null;
  onFloorClick: (idx: number | null) => void;
}) {
  // Building dimensions (scaled up for interior view)
  const W = building.footprint[0] * 0.8;
  const D = building.footprint[1] * 0.8;
  const FLOOR_H = 1.8;
  const totalH = building.floors * FLOOR_H;
  const color = ZONE_COLOR[building.zone] || '#94a3b8';

  // Devices grouped per floor
  const devicesByFloor = useMemo(() => {
    const byFloor: Record<number, Device[]> = {};
    const buildingRooms = MOCK.ROOMS.filter(r => r.buildingId === building.id);
    const buildingDevices = MOCK.DEVICES.filter(d => d.buildingId === building.id);
    buildingRooms.forEach(room => {
      const f = MOCK.FLOORS.find(fl => fl.id === room.floorId);
      if (!f) return;
      const floorDevices = buildingDevices.filter(d => d.roomId === room.id);
      if (!byFloor[f.floorNumber]) byFloor[f.floorNumber] = [];
      byFloor[f.floorNumber].push(...floorDevices);
    });
    return byFloor;
  }, [building.id]);

  // Compute device positions on each floor (deterministic grid)
  const deviceLayouts = useMemo(() => {
    const layouts: Record<number, { device: Device; pos: [number, number, number] }[]> = {};
    Object.entries(devicesByFloor).forEach(([fStr, devs]) => {
      const f = parseInt(fStr, 10);
      const cap = Math.min(devs.length, 14);
      layouts[f] = devs.slice(0, cap).map((d, i) => {
        const cols = 4;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = -W / 2 + 1 + (col + 0.5) * ((W - 2) / cols);
        const z = -D / 2 + 1 + (row + 0.5) * ((D - 2) / Math.max(1, Math.ceil(cap / cols)));
        const y = d.type === 'cam' ? FLOOR_H * 0.7 : d.type === 'ap' ? FLOOR_H * 0.85 : 0.3;
        return { device: d, pos: [x, y, z] as [number, number, number] };
      });
    });
    return layouts;
  }, [devicesByFloor, W, D, FLOOR_H]);

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 20, 10]} intensity={0.7} castShadow />
      <pointLight position={[0, totalH + 2, 0]} intensity={0.4} color="#22d3ee" />
      <hemisphereLight args={['#67e8f9', '#0f172a', 0.4]} />

      {/* Ground glow ring */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.max(W, D) * 0.7, Math.max(W, D) * 0.85, 48]} />
        <meshBasicMaterial color={color} transparent opacity={0.12} side={THREE.DoubleSide} />
      </mesh>

      <BuildingShell width={W} depth={D} height={totalH} color={color} />

      {/* Floors */}
      {Array.from({ length: building.floors }).map((_, i) => {
        const yPos = i * FLOOR_H + 0.05;
        const switchPos: [number, number, number] = [W / 2 - 0.6, 0.4, -D / 2 + 0.6];
        const isFocused = focusedFloor === i;
        const isDimmed = focusedFloor !== null && focusedFloor !== i;
        return (
          <Floor
            key={i}
            floorIdx={i}
            width={W}
            depth={D}
            yPos={yPos}
            devicesOnFloor={deviceLayouts[i] || []}
            switchPos={switchPos}
            isFocused={isFocused}
            isDimmed={isDimmed}
            onClick={() => onFloorClick(focusedFloor === i ? null : i)}
          />
        );
      })}

      {/* Router at top of building */}
      <RouterDevice position={[0, totalH + 0.2, 0]} />

      {/* Backbone uplink */}
      <BackboneUplink height={totalH} color="#22d3ee" />

      {/* Vertical riser cables (switch on each floor → router on top) */}
      {Array.from({ length: building.floors }).map((_, i) => {
        const switchPos: [number, number, number] = [W / 2 - 0.6, i * FLOOR_H + 0.5, -D / 2 + 0.6];
        const routerPos: [number, number, number] = [0, totalH + 0.3, 0];
        return (
          <PacketStream
            key={`riser-${i}`}
            from={switchPos}
            to={routerPos}
            color="#10b981"
            count={3}
            speed={0.4 + Math.random() * 0.3}
          />
        );
      })}

      <OrbitControls
        target={[0, totalH / 2, 0]}
        maxDistance={40}
        minDistance={6}
        maxPolarAngle={Math.PI / 2 - 0.05}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// Public component
// ────────────────────────────────────────────────────────────────────────────

export interface Building3DProps {
  building: Building;
}

export function Building3D({ building }: Building3DProps) {
  const [focusedFloor, setFocusedFloor] = useState<number | null>(null);

  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: 'radial-gradient(ellipse at center, rgba(15,23,42,0.4), var(--bg-0))',
      borderRadius: 12, overflow: 'hidden',
    }}>
      <Canvas
        shadows
        camera={{ position: [building.footprint[0] * 1.4, building.floors * 2, building.footprint[1] * 1.4], fov: 50 }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={null}>
          <Scene
            building={building}
            focusedFloor={focusedFloor}
            onFloorClick={setFocusedFloor}
          />
        </Suspense>
      </Canvas>

      {/* Floor stack control */}
      <div style={{
        position: 'absolute', top: 16, left: 16, padding: 8,
        background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)',
        borderRadius: 12, backdropFilter: 'blur(10px)', zIndex: 10,
        display: 'flex', flexDirection: 'column', gap: 4,
      }}>
        <div className="label" style={{ marginBottom: 4 }}>Floors</div>
        <button
          onClick={() => setFocusedFloor(null)}
          style={{
            padding: '6px 10px', fontSize: 11, borderRadius: 6,
            color: focusedFloor === null ? 'var(--primary-soft)' : 'var(--text-2)',
            background: focusedFloor === null ? 'rgba(16,185,129,0.15)' : 'transparent',
            border: 'none', cursor: 'pointer', textAlign: 'left',
          }}
        >
          All floors
        </button>
        {Array.from({ length: building.floors }).map((_, i) => {
          const fIdx = building.floors - 1 - i;
          return (
            <button
              key={fIdx}
              onClick={() => setFocusedFloor(fIdx)}
              style={{
                padding: '6px 10px', fontSize: 11, fontFamily: 'var(--font-jbmono)',
                borderRadius: 6,
                color: focusedFloor === fIdx ? '#22d3ee' : 'var(--text-2)',
                background: focusedFloor === fIdx ? 'rgba(34,211,238,0.15)' : 'transparent',
                border: 'none', cursor: 'pointer', textAlign: 'left',
              }}
            >
              F{fIdx} {fIdx === 0 ? '· ground' : ''}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{
        position: 'absolute', left: 16, bottom: 16, padding: '10px 12px',
        background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12,
        backdropFilter: 'blur(10px)', fontSize: 11, minWidth: 220, zIndex: 10,
      }}>
        <div className="label" style={{ marginBottom: 6 }}>Legend</div>
        {[
          { c: '#ef4444', label: 'Camera + vision cone' },
          { c: '#22d3ee', label: 'Wi-Fi AP + signal dome' },
          { c: '#fbbf24', label: 'Temp / sensor pulse' },
          { c: '#a78bfa', label: 'Motion sensor' },
          { c: '#10b981', label: 'Network packet stream' },
        ].map(({ c, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '3px 0', color: 'var(--text-2)' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: c, boxShadow: `0 0 8px ${c}` }} />
            {label}
          </div>
        ))}
      </div>

      {/* Tip */}
      <div style={{
        position: 'absolute', top: 16, right: 16, padding: '8px 12px',
        background: 'rgba(15,23,42,0.7)', border: '1px solid var(--line)', borderRadius: 12,
        backdropFilter: 'blur(10px)', fontSize: 11, color: 'var(--text-2)', zIndex: 10,
      }}>
        <div className="mono" style={{ color: 'var(--text)' }}>↻ drag · scroll zoom · click floor to focus</div>
      </div>
    </div>
  );
}
