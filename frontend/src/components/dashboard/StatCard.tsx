import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string | number
  detail?: string
  icon: ReactNode
  /** Make this the headline number of the row. */
  highlight?: boolean
}

export function StatCard({ label, value, detail, icon, highlight = false }: StatCardProps) {
  return (
    <div
      className={`rounded-xl border bg-white p-5 shadow-sm ${
        highlight ? 'border-blue-200 ring-1 ring-blue-100' : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="text-slate-400">{icon}</span>
      </div>
      <p className={`mt-2 font-semibold tracking-tight text-slate-900 ${highlight ? 'text-4xl' : 'text-3xl'}`}>
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </div>
  )
}
