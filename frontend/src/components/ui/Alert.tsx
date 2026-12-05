import { AlertTriangle, Info, XCircle } from 'lucide-react'
import type { ReactNode } from 'react'

type Tone = 'info' | 'warning' | 'error'

const styles: Record<Tone, { box: string; icon: ReactNode }> = {
  info: {
    box: 'border-blue-200 bg-blue-50 text-blue-900',
    icon: <Info className="h-4 w-4 shrink-0 text-blue-600" />,
  },
  warning: {
    box: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />,
  },
  error: {
    box: 'border-red-200 bg-red-50 text-red-900',
    icon: <XCircle className="h-4 w-4 shrink-0 text-red-600" />,
  },
}

interface AlertProps {
  tone: Tone
  title?: string
  children: ReactNode
}

export function Alert({ tone, title, children }: AlertProps) {
  const { box, icon } = styles[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-lg border p-3 text-sm ${box}`}>
      <div className="pt-0.5">{icon}</div>
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  )
}
