"use client";
import { ASSETS, ASSET_IDS, type Weights } from "./engine";

export const fmt = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export interface Series {
  label: string;
  color: string;
  points: number[];
  dashed?: boolean;
}

export function LineChart({ series }: { series: Series[] }) {
  const W = 360, H = 180, padL = 44, padR = 12, padT = 14, padB = 24;
  const all = series.flatMap((s) => s.points);
  let min = Math.min(...all), max = Math.max(...all);
  if (max - min < 1000) { max += 500; min -= 500; }
  const pad = (max - min) * 0.1;
  min -= pad; max += pad;
  const n = Math.max(...series.map((s) => s.points.length));
  const x = (i: number) => padL + (i * (W - padL - padR)) / Math.max(1, 5);
  const y = (v: number) => padT + ((max - v) / (max - min)) * (H - padT - padB);
  const ticks = [min + pad, (min + max) / 2, max - pad];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Capital por ronda">
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#334155" strokeDasharray="3 4" />
          <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="#94a3b8">{`$${(t / 1000).toFixed(1)}k`}</text>
        </g>
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="9" fill="#94a3b8">{i === 0 ? "Inicio" : `R${i}`}</text>
      ))}
      <line x1={padL} x2={W - padR} y1={y(10000)} y2={y(10000)} stroke="#64748b" strokeWidth="1" opacity="0.6" />
      {series.map((s) => (
        <g key={s.label}>
          <polyline
            fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
            strokeDasharray={s.dashed ? "5 4" : undefined}
            style={{ filter: `drop-shadow(0 0 4px ${s.color})` }}
            points={s.points.map((p, i) => `${x(i)},${y(p)}`).join(" ")}
          />
          {s.points.map((p, i) => (i < n ? <circle key={i} cx={x(i)} cy={y(p)} r={s.dashed ? 2 : 3.5} fill={s.color} /> : null))}
        </g>
      ))}
    </svg>
  );
}

export function Donut({ weights, size = 150 }: { weights: Weights; size?: number }) {
  const r = 50, c = 2 * Math.PI * r;
  const starts = ASSETS.map((_, i) => ASSETS.slice(0, i).reduce((s, a) => s + (weights[a.id] / 100) * c, 0));
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Portafolio">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#1e293b" strokeWidth="22" />
      {ASSETS.map((a, i) => {
        const len = (weights[a.id] / 100) * c;
        return (
          <circle
            key={a.id} cx="70" cy="70" r={r} fill="none" stroke={a.color} strokeWidth="22"
            strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-starts[i]}
            transform="rotate(-90 70 70)" style={{ transition: "all .3s" }}
          />
        );
      })}
      <text x="70" y="67" textAnchor="middle" fontSize="11" fill="#94a3b8">Tu</text>
      <text x="70" y="82" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#f8fafc">carrito</text>
    </svg>
  );
}

export function Bars({ weights }: { weights: Weights }) {
  return (
    <div className="space-y-1">
      {ASSET_IDS.map((id) => {
        const a = ASSETS.find((x) => x.id === id)!;
        return (
          <div key={id} className="flex items-center gap-2 text-xs">
            <span className="w-5">{a.emoji}</span>
            <div className="h-2 flex-1 overflow-hidden rounded bg-slate-800">
              <div className="h-full rounded transition-all" style={{ width: `${weights[id]}%`, background: a.color }} />
            </div>
            <span className="w-8 text-right tabular-nums text-slate-300">{weights[id]}%</span>
          </div>
        );
      })}
    </div>
  );
}
