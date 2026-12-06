import { formatPercent, type CountItem } from '../../lib/stats'

interface RankedBarListProps {
  items: CountItem[]
  /** What one item is called in tooltips, e.g. "conversations". */
  unit: string
}

/**
 * Horizontal bars, largest first, one colour. Each row has a name, a bar and
 * a count. Bars share one baseline so lengths are easy to compare.
 * Hovering a row shows the exact count and share.
 */
export function RankedBarList({ items, unit }: RankedBarListProps) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No data yet.</p>
  }

  const max = Math.max(...items.map((item) => item.count))
  const total = items.reduce((sum, item) => sum + item.count, 0)

  return (
    <ul className="space-y-3">
      {items.map((item) => {
        const tooltip = `${item.label}: ${item.count} ${unit} (${formatPercent(item.count / total)})`
        return (
          <li
            key={item.label}
            title={tooltip}
            aria-label={tooltip}
            className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-md sm:grid-cols-[11rem_1fr_2rem] hover:bg-slate-50"
          >
            <span className="truncate text-sm text-slate-700">{item.label}</span>
            <span className="text-right text-sm font-medium text-slate-900 tabular-nums sm:order-last">
              {item.count}
            </span>
            {/* Track (light) + fill (blue). Square at the baseline, rounded at the data end. */}
            <div className="col-span-2 h-2 rounded-r bg-blue-50 sm:col-span-1">
              <div className="h-2 rounded-r bg-blue-600" style={{ width: `${(item.count / max) * 100}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
