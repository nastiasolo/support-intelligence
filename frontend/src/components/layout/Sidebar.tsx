import { History, LayoutDashboard, ScanText, ShieldCheck } from 'lucide-react'
import type { PageId } from '../../types'

const navItems: { id: PageId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analyzer', label: 'Transcript Analyzer', icon: ScanText },
  { id: 'history', label: 'History', icon: History },
]

interface SidebarProps {
  activePage: PageId
  onNavigate: (page: PageId) => void
}

/**
 * On wide screens: a vertical sidebar on the left.
 * On small screens: a horizontal bar at the top.
 */
export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="border-b border-slate-200 bg-white md:fixed md:inset-y-0 md:left-0 md:w-64 md:border-r md:border-b-0">
      <div className="flex items-center gap-2 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">Support Call Analyzer</p>
          <p className="text-xs text-slate-500">AI Operations</p>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = id === activePage
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          )
        })}
      </nav>

      <p className="hidden px-5 pt-6 text-xs leading-relaxed text-slate-400 md:block">
        Educational prototype. Use synthetic data only.
      </p>
    </aside>
  )
}
