import React, { useId, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

/**
 * Small HTML charts for the admin reports.
 * Series colours: pink = sales, purple = profit. Validated as a pair
 * (CVD ΔE 14.3, normal ΔE 26.2, both ≥ 3:1 on white). Text never uses the series colour.
 */
export const SERIES = { sales: '#FF2E93', profit: '#873BDA' } as const

/** Rounds an axis maximum up to a clean value and returns evenly spaced ticks. */
function niceTicks(max: number, count = 4) {
  if (max <= 0) return { top: 1, ticks: [0, 1] }
  const raw = max / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!
  const top = Math.ceil(max / step) * step
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) }
}

const compact = (n: number) => (Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e4 ? `${+(n / 1e3).toFixed(0)}K` : n.toLocaleString('en-LK'))

export type Point = { label: string; detail: string; value: number }

/** Column chart: one series, columns ≤ 24px wide with a 4px rounded top, hover/focus tooltip, table view. */
export function ColumnChart({ data, color, format, title, height = 220, extra }: {
  data: Point[]
  color: string
  format: (n: number) => string
  title: string
  height?: number
  /** Extra tooltip line for a column. */
  extra?: (i: number) => string | undefined
}) {
  const [hover, setHover] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  const id = useId()
  const { top, ticks } = niceTicks(Math.max(...data.map((d) => d.value), 0))
  const every = Math.ceil(data.length / 8)
  const h = hover !== null ? data[hover] : null

  return (
    <figure className="m-0">
      <figcaption className="sr-only">{title}</figcaption>
      {table ? (
        <div className="max-h-[260px] overflow-y-auto rounded-xl border border-line">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-cream"><tr><th className="px-3 py-2 text-left text-xs font-extrabold uppercase text-plum-soft">Period</th><th className="px-3 py-2 text-right text-xs font-extrabold uppercase text-plum-soft">Value</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.detail} className="border-t border-line"><td className="px-3 py-1.5">{d.detail}</td><td className="px-3 py-1.5 text-right font-bold tabular-nums">{format(d.value)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2">
          <div className="relative w-11 shrink-0 text-right text-[11px] tabular-nums text-plum-soft" style={{ height }} aria-hidden>
            {ticks.map((t) => <span key={t} className="absolute right-0" style={{ bottom: `${(t / top) * 100}%`, transform: 'translateY(50%)' }}>{compact(t)}</span>)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="relative" style={{ height }} onMouseLeave={() => setHover(null)}>
              {ticks.map((t) => <div key={t} className="absolute inset-x-0 h-px bg-plum/[0.08]" style={{ bottom: `${(t / top) * 100}%` }} aria-hidden />)}
              <div className="absolute inset-0 flex items-end" role="list" aria-label={title}>
                {data.map((d, i) => (
                  <div
                    key={d.detail}
                    role="listitem"
                    tabIndex={0}
                    aria-label={`${d.detail}: ${format(d.value)}`}
                    onMouseEnter={() => setHover(i)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(null)}
                    className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center outline-none"
                  >
                    <span
                      className="block w-[64%] max-w-6 rounded-t-[4px] transition-opacity duration-150"
                      style={{ height: `${Math.max(d.value > 0 ? 1 : 0, (d.value / top) * 100)}%`, background: color, opacity: hover === null || hover === i ? 1 : 0.45 }}
                    />
                  </div>
                ))}
              </div>
              {h && hover !== null && (
                <div
                  role="tooltip"
                  id={id}
                  className="pointer-events-none absolute z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-plum px-2.5 py-1.5 text-xs text-white shadow-lg"
                  style={{ left: `clamp(60px, ${((hover + 0.5) / data.length) * 100}%, calc(100% - 60px))`, bottom: `calc(${Math.min(88, (h.value / top) * 100)}% + 8px)` }}
                >
                  <div className="text-white/70">{h.detail}</div>
                  <div className="font-bold tabular-nums">{format(h.value)}</div>
                  {extra?.(hover) && <div className="text-white/70">{extra(hover)}</div>}
                </div>
              )}
            </div>
            <div className="mt-1.5 flex text-[11px] text-plum-soft" aria-hidden>
              {data.map((d, i) => <span key={d.detail} className="min-w-0 flex-1 truncate text-center">{i % every === 0 ? d.label : ''}</span>)}
            </div>
          </div>
        </div>
      )}
      <button onClick={() => setTable(!table)} className="mt-2 text-xs font-bold text-purple hover:underline">{table ? 'Show chart' : 'View as table'}</button>
    </figure>
  )
}

/** Horizontal bars, one hue, value printed at the tip in text colour. */
export function BarList({ rows, color, format, title }: {
  rows: { key: string; label: React.ReactNode; value: number; sub?: string; onClick?: () => void }[]
  color: string
  format: (n: number) => string
  title: string
}) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="space-y-2.5" aria-label={title}>
      {rows.map((r) => {
        const Tag = r.onClick ? 'button' : 'div'
        return (
          <li key={r.key}>
            <Tag onClick={r.onClick} title={`${r.sub ?? ''}`} className={`grid w-full grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 text-left text-sm sm:grid-cols-[minmax(0,11rem)_1fr] ${r.onClick ? 'rounded-lg hover:bg-cream/60' : ''}`}>
              <span className="truncate font-bold">{r.label}</span>
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-3 rounded-r-[4px]" style={{ width: `${Math.max(r.value > 0 ? 1.5 : 0, (r.value / max) * 78)}%`, background: color }} />
                <span className="shrink-0 text-xs font-bold tabular-nums">{format(r.value)}</span>
                {r.sub && <span className="hidden shrink-0 text-xs text-plum-soft sm:inline">{r.sub}</span>}
              </span>
            </Tag>
          </li>
        )
      })}
    </ul>
  )
}

/** Tall segmented bar: one whole split into parts; shares printed inside when they fit; legend below. */
export function SegmentedBar({ parts, format }: { parts: { label: string; value: number; color: string }[]; format: (n: number) => string }) {
  const total = parts.reduce((t, p) => t + p.value, 0) || 1
  return (
    <div>
      <div className="flex h-7 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label} ${format(p.value)} (${Math.round((p.value / total) * 100)}%)`).join(', ')}>
        {parts.filter((p) => p.value > 0).map((p) => {
          const share = (p.value / total) * 100
          return (
            <div key={p.label} title={`${p.label}: ${format(p.value)} (${Math.round(share)}%)`} className="flex items-center rounded-[4px] px-2 text-xs font-extrabold text-white" style={{ width: `${share}%`, background: p.color }}>
              {share >= 12 && `${Math.round(share)}%`}
            </div>
          )
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />
            <span className="text-plum-soft">{p.label}</span><b className="tabular-nums">{format(p.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Stat tile with a signed change vs the previous period. `goodWhenUp=false` for costs. */
export function Kpi({ label, value, change, goodWhenUp = true, note, hero }: { label: string; value: string; change?: number | null; goodWhenUp?: boolean; note?: string; hero?: boolean }) {
  const dir = change === undefined || change === null ? null : Math.abs(change) < 0.5 ? 0 : change > 0 ? 1 : -1
  const good = dir === null || dir === 0 ? null : (dir > 0) === goodWhenUp
  const Icon = dir === 1 ? ArrowUpRight : dir === -1 ? ArrowDownRight : Minus
  return (
    <div className={`min-w-0 rounded-2xl border border-line bg-white p-4 ${hero ? 'sm:p-5' : ''}`}>
      <div className="text-xs font-bold text-plum-soft">{label}</div>
      <div className={`mt-1 truncate font-sans font-extrabold tracking-tight ${hero ? 'text-4xl sm:text-5xl' : 'text-2xl'}`}>{value}</div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
        {dir !== null && (
          <span className={`inline-flex items-center gap-0.5 font-bold ${good === null ? 'text-plum-soft' : good ? 'text-success' : 'text-danger'}`}>
            <Icon className="h-3.5 w-3.5" />{dir === 0 ? 'No change' : `${change! > 0 ? '+' : ''}${change!.toFixed(1)}%`}
          </span>
        )}
        {change === null && <span className="text-plum-soft">No earlier period to compare</span>}
        {note && <span className="text-plum-soft">{note}</span>}
      </div>
    </div>
  )
}
