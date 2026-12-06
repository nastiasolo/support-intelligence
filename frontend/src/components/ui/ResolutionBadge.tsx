import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react'
import type { ResolutionStatus } from '../../types'

const styles: Record<ResolutionStatus, { classes: string; Icon: typeof CheckCircle2 }> = {
  Resolved: { classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200', Icon: CheckCircle2 },
  'Partially Resolved': { classes: 'bg-amber-50 text-amber-700 ring-amber-200', Icon: CircleDashed },
  Unresolved: { classes: 'bg-red-50 text-red-700 ring-red-200', Icon: XCircle },
}

export function ResolutionBadge({ status }: { status: ResolutionStatus }) {
  const { classes, Icon } = styles[status]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${classes}`}>
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  )
}
