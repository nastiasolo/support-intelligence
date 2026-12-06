import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react'
import { formatPercent } from '../../lib/stats'

interface ResolutionSplitProps {
  resolved: number
  partiallyResolved: number
  unresolved: number
}

/**
 * One bar split into the three outcomes. The colours are status colours, so
 * each part also has an icon and a name in the legend (never colour alone).
 */
export function ResolutionSplit({ resolved, partiallyResolved, unresolved }: ResolutionSplitProps) {
  const total = resolved + partiallyResolved + unresolved
  if (total === 0) return <p className="text-sm text-slate-500">No data yet.</p>

  const parts = [
    { label: 'Resolved', count: resolved, bar: 'bg-emerald-600 text-white', Icon: CheckCircle2, iconColor: 'text-emerald-600' },
    { label: 'Partially resolved', count: partiallyResolved, bar: 'bg-amber-400 text-slate-900', Icon: CircleDashed, iconColor: 'text-amber-500' },
    { label: 'Unresolved', count: unresolved, bar: 'bg-red-600 text-white', Icon: XCircle, iconColor: 'text-red-600' },
  ]

  return (
    <div>
      <div className="flex h-7 gap-0.5" role="img" aria-label={parts.map((p) => `${p.label}: ${p.count}`).join(', ')}>
        {parts
          .filter((part) => part.count > 0)
          .map((part) => {
            const share = part.count / total
            return (
              <div
                key={part.label}
                title={`${part.label}: ${part.count} (${formatPercent(share)})`}
                className={`flex items-center rounded px-2 text-xs font-semibold ${part.bar}`}
                style={{ width: `${share * 100}%` }}
              >
                {/* Only print the share if the block is wide enough for it. */}
                {share >= 0.12 && formatPercent(share)}
              </div>
            )
          })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {parts.map(({ label, count, Icon, iconColor }) => (
          <li key={label} className="flex items-center gap-1.5 text-slate-700">
            <Icon className={`h-4 w-4 ${iconColor}`} />
            {label}
            <span className="font-medium text-slate-900 tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
