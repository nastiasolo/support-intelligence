import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  icon?: ReactNode
  actions?: ReactNode // optional buttons shown on the right of the title
  children: ReactNode
  className?: string
}

export function Card({ title, icon, actions, children, className = '' }: CardProps) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {title && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            {icon}
            {title}
          </h2>
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}
