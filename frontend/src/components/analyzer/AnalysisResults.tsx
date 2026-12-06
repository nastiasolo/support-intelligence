import {
  AlertOctagon,
  ArrowRightCircle,
  FileSearch,
  Lightbulb,
  ListChecks,
  MessageSquareText,
  SearchX,
  UserRound,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { ConversationAnalysis } from '../../types'
import { Card } from '../ui/Card'
import { ResolutionBadge } from '../ui/ResolutionBadge'

/** A small labelled value in the overview row. */
function OverviewItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      {children}
    </div>
  )
}

/** One finding (e.g. "What went wrong") as a titled card. */
function FindingCard({ title, icon, text }: { title: string; icon: ReactNode; text: string }) {
  return (
    <Card title={title} icon={icon} className="h-full">
      <p className="text-sm leading-relaxed text-slate-700">{text}</p>
    </Card>
  )
}

interface AnalysisResultsProps {
  analysis: ConversationAnalysis
  anonymizedText: string
}

export function AnalysisResults({ analysis, anonymizedText }: AnalysisResultsProps) {
  const iconClass = 'h-4 w-4 text-slate-400'
  const isResolved = analysis.resolution_status === 'Resolved'

  return (
    <div className="space-y-4">
      {/* Overview: the three things to scan first */}
      <Card>
        <div className="grid gap-5 sm:grid-cols-3">
          <OverviewItem label="Resolution">
            <ResolutionBadge status={analysis.resolution_status} />
          </OverviewItem>
          <OverviewItem label="Issue category">
            <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
              {analysis.issue_category}
            </span>
          </OverviewItem>
          <OverviewItem label="Escalation">
            {analysis.escalation_required ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
                <UserRound className="h-4 w-4" /> Human follow-up required
              </span>
            ) : (
              <span className="text-sm text-slate-600">Not required</span>
            )}
          </OverviewItem>
        </div>
      </Card>

      {/* The root cause gets the most visual weight (red only if there was a failure) */}
      <div className={`rounded-xl border p-5 ${isResolved ? 'border-slate-200 bg-white' : 'border-red-200 bg-red-50/60'}`}>
        <p className={`mb-1 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase ${isResolved ? 'text-slate-500' : 'text-red-700'}`}>
          <AlertOctagon className="h-4 w-4" /> Failure reason
        </p>
        <p className="text-base font-medium text-slate-900">{analysis.failure_reason}</p>
        {analysis.failure_category !== 'None' && (
          <span className="mt-2 inline-block rounded-md bg-white px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200 ring-inset">
            {analysis.failure_category}
          </span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <FindingCard title="What went wrong" icon={<SearchX className={iconClass} />} text={analysis.what_went_wrong} />
        <FindingCard
          title="Missing information"
          icon={<FileSearch className={iconClass} />}
          text={analysis.missing_information}
        />
        <FindingCard
          title="Suggested improvement"
          icon={<Lightbulb className="h-4 w-4 text-blue-500" />}
          text={analysis.suggested_improvement}
        />
        <FindingCard
          title="Recommended action"
          icon={<ArrowRightCircle className="h-4 w-4 text-blue-500" />}
          text={analysis.recommended_action}
        />
      </div>

      <FindingCard
        title="Conversation summary"
        icon={<MessageSquareText className={iconClass} />}
        text={analysis.conversation_summary}
      />

      <details className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900">
          <ListChecks className={iconClass} />
          Anonymized transcript that was analyzed
        </summary>
        <pre className="mx-5 mb-5 max-h-96 overflow-auto rounded-lg bg-slate-50 p-3 font-mono text-sm whitespace-pre-wrap text-slate-700">
          {anonymizedText}
        </pre>
      </details>
    </div>
  )
}
