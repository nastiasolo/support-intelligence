import { useState } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { AnalyzerPage } from './pages/AnalyzerPage'
import { PlaceholderPage } from './pages/PlaceholderPage'
import type { PageId } from './types'

// With only three sections, a piece of state is simpler than a router library.
export default function App() {
  const [activePage, setActivePage] = useState<PageId>('analyzer')

  return (
    <div className="min-h-screen">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="px-4 py-6 sm:px-8 md:ml-64">
        <div className="mx-auto max-w-6xl">
          {activePage === 'dashboard' && (
            <PlaceholderPage title="Dashboard" description="Overview of analyzed support calls." />
          )}
          {activePage === 'analyzer' && <AnalyzerPage />}
          {activePage === 'history' && (
            <PlaceholderPage title="History" description="Conversations analyzed in this session." />
          )}
        </div>
      </main>
    </div>
  )
}
