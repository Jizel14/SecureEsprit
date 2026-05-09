'use client';
// React/SVG ports of charts.js

import React from 'react';

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: string;
  dot?: boolean;
}

export function Sparkline({ data, width = 200, height = 28, stroke = 'var(--primary)', fill = 'var(--primary)', dot = true }: SparklineProps) {
  if (!data || data.length === 0) return <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} />;

  const w = width;
  const h = height;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = (max - min) || 1;

  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * (w - 2) + 1;
    const y = h - 2 - ((v - min) / span) * (h - 4);
    return [x, y] as [number, number];
  });

  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const da = d + ` L ${w - 1} ${h - 1} L 1 ${h - 1} Z`;
  const last = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} className="spark">
      <path d={da} fill={fill} opacity={0.16} />
      <path d={d} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      {dot && <circle cx={last[0]} cy={last[1]} r={2.5} fill={stroke} />}
    </svg>
  );
}

interface StackedAreaSeries {
  name: string;
  color: string;
  data: { ts: number; value: number }[];
}

interface StackedAreaProps {
  series: StackedAreaSeries[];
  height?: number;
}

export function StackedArea({ series, height = 200 }: StackedAreaProps) {
  const W = 600;
  const H = height;
  const pad = { l: 30, r: 12, t: 14, b: 22 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  if (!series || series.length === 0) return <div style={{ height: H }} />;

  const labels = series[0].data.map(d => d.ts);
  const stacks = labels.map((_, i) => series.reduce((s, ser) => s + ser.data[i].value, 0));
  const max = Math.max(...stacks) * 1.1;

  const accum = labels.map(() => 0);
  const paths: { area: string; line: string; color: string; name: string }[] = [];

  series.forEach(ser => {
    const upper = labels.map((_, i) => accum[i] + ser.data[i].value);
    const path = upper.map((v, i) => {
      const x = pad.l + (i / (labels.length - 1)) * innerW;
      const y = pad.t + innerH - (v / max) * innerH;
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
    const back = accum.slice().reverse().map((v, j) => {
      const i = labels.length - 1 - j;
      const x = pad.l + (i / (labels.length - 1)) * innerW;
      const y = pad.t + innerH - (v / max) * innerH;
      return `L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
    paths.push({ area: path + ' ' + back + ' Z', line: path, color: ser.color, name: ser.name });
    labels.forEach((_, i) => (accum[i] = upper[i]));
  });

  const gridLines = Array.from({ length: 5 }, (_, g) => g);

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {gridLines.map(g => {
          const y = pad.t + (g / 4) * innerH;
          const v = (1 - g / 4) * max;
          return (
            <g key={g}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray={g === 4 ? '0' : '2 4'} />
              <text x={4} y={y + 4} fill="rgba(255,255,255,0.35)" fontSize={10} fontFamily="JetBrains Mono">{v.toFixed(0)}</text>
            </g>
          );
        })}
        {labels.map((ts, i) => {
          if (i % 4 !== 0) return null;
          const x = pad.l + (i / (labels.length - 1)) * innerW;
          const d = new Date(ts);
          return (
            <text key={i} x={x} y={H - 6} fill="rgba(255,255,255,0.35)" fontSize={10} fontFamily="JetBrains Mono" textAnchor="middle">
              {String(d.getHours()).padStart(2, '0')}h
            </text>
          );
        })}
        {paths.map((p, i) => (
          <g key={i}>
            <path d={p.area} fill={p.color} opacity={0.55} />
            <path d={p.line} fill="none" stroke={p.color} strokeWidth={1.2} />
          </g>
        ))}
      </svg>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-2)', marginTop: 6 }}>
        {series.map(s => (
          <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color, display: 'inline-block' }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

interface BarGroup {
  label: string;
  values: number[];
  colors: string[];
}

interface BarChartProps {
  groups: BarGroup[];
  height?: number;
}

export function BarChart({ groups, height = 220 }: BarChartProps) {
  const W = 600;
  const H = height;
  const pad = { l: 30, r: 12, t: 14, b: 32 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  if (!groups || groups.length === 0) return <div style={{ height: H }} />;

  const allVals = groups.flatMap(g => g.values);
  const max = Math.max(...allVals) * 1.15;
  const gridLines = Array.from({ length: 5 }, (_, g) => g);
  const groupW = innerW / groups.length;
  const barCount = groups[0].values.length;
  const barW = Math.min(18, (groupW * 0.8) / barCount);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
      {gridLines.map(g => {
        const y = pad.t + (g / 4) * innerH;
        const v = (1 - g / 4) * max;
        return (
          <g key={g}>
            <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="rgba(255,255,255,0.05)" />
            <text x={4} y={y + 4} fill="rgba(255,255,255,0.35)" fontSize={10} fontFamily="JetBrains Mono">{v.toFixed(0)}</text>
          </g>
        );
      })}
      {groups.map((g, gi) => {
        const cx = pad.l + groupW * gi + groupW / 2;
        return (
          <g key={gi}>
            {g.values.map((v, vi) => {
              const x = cx - (barCount * barW) / 2 + vi * barW;
              const ht = (v / max) * innerH;
              const y = pad.t + innerH - ht;
              return <rect key={vi} x={x} y={y} width={barW - 2} height={ht} fill={g.colors[vi]} rx={2} opacity={vi === 0 ? 1 : 0.55} />;
            })}
            <text x={cx} y={H - 10} fill="rgba(255,255,255,0.55)" fontSize={10} textAnchor="middle" fontFamily="JetBrains Mono">{g.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

interface HbarItem {
  label: string;
  value: number;
  color?: string;
  threshold?: number;
}

interface HbarProps {
  items: HbarItem[];
  max?: number;
}

export function Hbar({ items, max: maxProp }: HbarProps) {
  const max = maxProp || Math.max(...items.map(i => i.value)) * 1.1;
  return (
    <div>
      {items.map((it, idx) => (
        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 60px', gap: 10, alignItems: 'center', padding: '6px 0', fontSize: 12 }}>
          <span className="muted">{it.label}</span>
          <span style={{ position: 'relative', height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
            <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(it.value / max * 100).toFixed(1)}%`, background: it.color || 'var(--primary)', borderRadius: 99 }} />
            {it.threshold && (
              <span style={{ position: 'absolute', top: -2, bottom: -2, left: `${(it.threshold / max * 100).toFixed(1)}%`, width: 1, background: 'var(--warning)' }} />
            )}
          </span>
          <span className="mono" style={{ textAlign: 'right', color: 'var(--text-2)' }}>{it.value.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

interface GaugeProps {
  value: number;
  size?: number;
  color?: string;
  label?: string;
}

export function Gauge({ value, size = 110, color = 'var(--primary)', label }: GaugeProps) {
  const w = size;
  const h = size;
  const cx = w / 2;
  const cy = h * 0.62;
  const r = w * 0.40;

  function arcPath(a1: number, a2: number) {
    const rad = (a: number) => (a - 90) * Math.PI / 180;
    const x1 = cx + r * Math.cos(rad(a1));
    const y1 = cy + r * Math.sin(rad(a1));
    const x2 = cx + r * Math.cos(rad(a2));
    const y2 = cy + r * Math.sin(rad(a2));
    const large = a2 - a1 > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  }

  const v = Math.max(0, Math.min(100, value));
  const a = 210 + (v / 100) * 120;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}>
      <path d={arcPath(210, 330)} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth={8} strokeLinecap="round" />
      <path d={arcPath(210, a)} fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" />
      <text x={cx} y={cy + 4} textAnchor="middle" fill="#e2e8f0" fontSize={22} fontFamily="JetBrains Mono" fontWeight={600}>{value.toFixed(1)}%</text>
      {label && <text x={cx} y={cy + 22} textAnchor="middle" fill="rgba(148,163,184,0.9)" fontSize={10}>{label}</text>}
    </svg>
  );
}

export function colorScale(t: number): string {
  const stops: [number, number, number][] = [[16, 185, 129], [251, 191, 36], [239, 68, 68]];
  const i = t < 0.5 ? 0 : 1;
  const lt = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const a = stops[i], b = stops[i + 1];
  const rv = Math.round(a[0] + (b[0] - a[0]) * lt);
  const gv = Math.round(a[1] + (b[1] - a[1]) * lt);
  const bv = Math.round(a[2] + (b[2] - a[2]) * lt);
  return `rgba(${rv},${gv},${bv},${(0.25 + 0.65 * t).toFixed(2)})`;
}
