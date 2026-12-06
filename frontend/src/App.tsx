import { useState } from 'react'
import { Sidebar } from './components/layout/Sidebar'
import { AnalyzerPage } from './pages/AnalyzerPage'
import { DashboardPage } from './pages/DashboardPage'
import { HistoryPage } from './pages/HistoryPage'
import type { AnalyzedConversation, ConversationAnalysis, PageId } from './types'

// With only three sections, a piece of state is simpler than a router library.
export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard')

  // Session history lives here so both the Dashboard and History pages can
  // read it. It is plain React state: nothing is saved to disk or the
  // browser, and it is gone when the page is reloaded.
  const [history, setHistory] = useState<AnalyzedConversation[]>([])

  function addToHistory(analysis: ConversationAnalysis, anonymizedText: string) {
    const item: AnalyzedConversation = {
      id: crypto.randomUUID(),
      analyzedAt: new Date().toISOString(),
      analysis,
      anonymizedText,
    }
    setHistory((previous) => [...previous, item])
  }

  // All pages stay mounted and inactive ones are hidden. This way switching
  // to the Dashboard mid-review does not throw away the analyzer's progress.
  return (
    <div className="min-h-screen">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="px-4 py-6 sm:px-8 md:ml-64">
        <div className="mx-auto max-w-6xl">
          <div hidden={activePage !== 'dashboard'}>
            <DashboardPage history={history} />
          </div>
          <div hidden={activePage !== 'analyzer'}>
            <AnalyzerPage onAnalyzed={addToHistory} />
          </div>
          <div hidden={activePage !== 'history'}>
            <HistoryPage history={history} onStartAnalyzing={() => setActivePage('analyzer')} />
          </div>
        </div>
      </main>
    </div>
  )
}
