import { useMemo, useState } from 'react'
import type { WavePoint } from '../lib/cipher'

type Props = { points: WavePoint[] }
export default function WaveGraph({ points }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const width = 760, height = 226, pad = { top: 18, right: 18, bottom: 28, left: 36 }
  const x = (i: number) => pad.left + (points.length <= 1 ? 0 : i / (points.length - 1)) * (width - pad.left - pad.right)
  const y = (v: number) => pad.top + (94 - v) / 94 * (height - pad.top - pad.bottom)
  const lines = useMemo(() => points.length ? [
    points.map(p => `${x(p.index)},${y(p.inputVal)}`).join(' '),
    points.map(p => `${x(p.index)},${y(p.transformedVal)}`).join(' '),
  ] : ['', ''], [points])
  const active = hover === null ? null : points[hover]
  return <div className="relative">
    <div className="mb-3 flex flex-wrap items-center gap-4 text-[11px] text-slate-400"><span className="flex items-center gap-2"><i className="h-0.5 w-4 bg-cyan-400"/>INPUT INDEX</span><span className="flex items-center gap-2"><i className="h-0.5 w-4 bg-mint"/>WAVE OUTPUT</span><span className="ml-auto font-mono">RANGE 0—94</span></div>
    <div className="overflow-x-auto"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Input and wave transformed values by character index" className="h-auto min-w-[520px] w-full">
      {[0, 23, 47, 70, 94].map(v => <g key={v}><line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} stroke="#263244" strokeDasharray="3 5"/><text x={pad.left - 8} y={y(v) + 4} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">{v}</text></g>)}
      {points.length > 1 && <><polyline points={lines[0]} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinejoin="round"/><polyline points={lines[1]} fill="none" stroke="#6ee7c2" strokeWidth="2" strokeLinejoin="round"/></>}
      {points.map(p => <g key={p.index} onMouseEnter={() => setHover(p.index)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.index)} onBlur={() => setHover(null)} tabIndex={0} role="button" aria-label={`Character ${p.char}, input ${p.inputVal}, output ${p.transformedVal}`}><circle cx={x(p.index)} cy={y(p.inputVal)} r={hover === p.index ? 4 : 2.5} fill="#38bdf8"/><circle cx={x(p.index)} cy={y(p.transformedVal)} r={hover === p.index ? 4 : 2.5} fill="#6ee7c2"/><rect x={x(p.index) - Math.max(8, (width - pad.left - pad.right) / Math.max(points.length, 1) / 2)} y={pad.top} width={Math.max(16, (width - pad.left - pad.right) / Math.max(points.length, 1))} height={height - pad.top - pad.bottom} fill="transparent"/></g>)}
      {points.length === 1 && <><circle cx={x(0)} cy={y(points[0].inputVal)} r="4" fill="#38bdf8"/><circle cx={x(0)} cy={y(points[0].transformedVal)} r="4" fill="#6ee7c2"/></>}
      <text x={width - pad.right} y={height - 5} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="monospace">CHARACTER INDEX →</text>
    </svg></div>
    {active && <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg border border-slate-700/70 bg-slate-950/70 p-3 font-mono text-[11px] sm:grid-cols-5"><span className="text-slate-400">IDX <b className="text-white">{active.index}</b></span><span className="text-slate-400">CHAR <b className="text-white">{JSON.stringify(active.char)}</b></span><span className="text-slate-400">HEX <b className="text-white">{active.inputVal.toString(16).toUpperCase().padStart(2, '0')}</b></span><span className="text-slate-400">BIN <b className="text-white">{active.inputVal.toString(2).padStart(8, '0')}</b></span><span className="text-mint">OUT <b>{active.transformedVal}</b></span></div>}
  </div>
}
