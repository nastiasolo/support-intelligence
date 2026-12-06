import { CheckCircle2, MessagesSquare, Target, XCircle } from 'lucide-react'
import { useState } from 'react'
import { RankedBarList } from '../components/dashboard/RankedBarList'
import { ResolutionSplit } from '../components/dashboard/ResolutionSplit'
import { StatCard } from '../components/dashboard/StatCard'
import { PageHeader } from '../components/layout/PageHeader'
import { Card } from '../components/ui/Card'
import { sampleAnalyses } from '../data/sampleAnalyses'
import { computeDashboardStats, formatPercent } from '../lib/stats'
import type { AnalyzedConversation } from '../types'

interface DashboardPageProps {
  history: AnalyzedConversation[]
}

export function DashboardPage({ history }: DashboardPageProps) {
  const [includeSamples, setIncludeSamples] = useState(true)

  const analyses = [...(includeSamples ? sampleAnalyses : []), ...history.map((item) => item.analysis)]
  const stats = computeDashboardStats(analyses)

  return (
    <>
      <PageHeader title="Dashboard" description="How well the AI support agent resolves customer issues, and why it fails." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-slate-500">
          {includeSamples ? `${sampleAnalyses.length} sample conversations + ` : ''}
          {history.length} analyzed this session
        </p>
        <label className="flex cursor-pointer items-center gap-2 text-slate-700">
          <input
            type="checkbox"
            checked={includeSamples}
            onChange={(event) => setIncludeSamples(event.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          Include sample data
        </label>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="AI resolution rate"
          value={stats.resolutionRate === null ? '–' : formatPercent(stats.resolutionRate)}
          detail="Fully resolved without a human"
          icon={<Target className="h-4 w-4" />}
          highlight
        />
        <StatCard
          label="Analyzed conversations"
          value={stats.total}
          detail={`${stats.escalations} need human follow-up`}
          icon={<MessagesSquare className="h-4 w-4" />}
        />
        <StatCard label="Resolved" value={stats.resolved} icon={<CheckCircle2 className="h-4 w-4" />} />
        <StatCard
          label="Unresolved"
          value={stats.unresolved}
          detail={`+ ${stats.partiallyResolved} partially resolved`}
          icon={<XCircle className="h-4 w-4" />}
        />
      </div>

      <div className="space-y-6">
        <Card title="Resolution outcomes">
          <ResolutionSplit
            resolved={stats.resolved}
            partiallyResolved={stats.partiallyResolved}
            unresolved={stats.unresolved}
          />
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Most common issue categories">
            <RankedBarList items={stats.byCategory} unit="conversations" />
          </Card>
          <Card title="Most common failure types">
            <RankedBarList items={stats.byFailureCategory} unit="failed conversations" />
          </Card>
        </div>
      </div>
    </>
  )
}
