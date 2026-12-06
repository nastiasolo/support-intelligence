import { ChevronRight, History, ScanText } from 'lucide-react'
import { useState } from 'react'
import { AnalysisResults } from '../components/analyzer/AnalysisResults'
import { PageHeader } from '../components/layout/PageHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ResolutionBadge } from '../components/ui/ResolutionBadge'
import type { AnalyzedConversation } from '../types'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

interface HistoryPageProps {
  history: AnalyzedConversation[]
  onStartAnalyzing: () => void
}

export function HistoryPage({ history, onStartAnalyzing }: HistoryPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = history.find((item) => item.id === selectedId)

  // Newest first.
  const rows = [...history].reverse()

  return (
    <>
      <PageHeader
        title="History"
        description="Conversations analyzed in this session. Only anonymized text is kept, and only until the page is reloaded."
      />

      {rows.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-8 text-center">
            <History className="mb-3 h-8 w-8 text-slate-300" />
            <p className="font-medium text-slate-900">No conversations analyzed yet</p>
            <p className="mb-4 text-sm text-slate-500">Results from the Transcript Analyzer will appear here.</p>
            <Button onClick={onStartAnalyzing}>
              <ScanText className="h-4 w-4" />
              Analyze a transcript
            </Button>
          </div>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Issue category</th>
                <th className="px-4 py-3">Resolution</th>
                <th className="px-4 py-3">Failure reason</th>
                <th className="w-8 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((item) => {
                const isSelected = item.id === selectedId
                return (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(isSelected ? null : item.id)}
                    className={`cursor-pointer ${isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {dateFormat.format(new Date(item.analyzedAt))}
                    </td>
                    <td className="px-4 py-3 text-slate-900">{item.analysis.issue_category}</td>
                    <td className="px-4 py-3">
                      <ResolutionBadge status={item.analysis.resolution_status} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.analysis.failure_reason}</td>
                    <td className="px-4 py-3 text-slate-400">
                      <ChevronRight className={`h-4 w-4 transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Analysis from {dateFormat.format(new Date(selected.analyzedAt))}
          </h2>
          <AnalysisResults analysis={selected.analysis} anonymizedText={selected.anonymizedText} />
        </div>
      )}
    </>
  )
}
