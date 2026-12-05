import { ShieldAlert, ShieldCheck } from 'lucide-react'
import type { PrivacyReport } from '../../types'
import { Alert } from '../ui/Alert'
import { Card } from '../ui/Card'

interface PrivacySummaryProps {
  report: PrivacyReport
}

export function PrivacySummary({ report }: PrivacySummaryProps) {
  const HeaderIcon = report.requires_manual_review ? ShieldAlert : ShieldCheck
  const iconColor = report.requires_manual_review ? 'text-amber-500' : 'text-blue-600'

  return (
    <Card title="Privacy scan complete" icon={<HeaderIcon className={`h-4 w-4 ${iconColor}`} />}>
      <p className="text-3xl font-semibold text-slate-900">{report.total_detected}</p>
      <p className="mb-4 text-sm text-slate-500">items detected and anonymized</p>

      {report.entities.length > 0 && (
        <ul className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200">
          {report.entities.map((entity) => (
            <li key={entity.entity_type} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="text-slate-700">{entity.label}</span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                {entity.count}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-3">
        {report.requires_manual_review && (
          <Alert tone="warning" title="Manual review required">
            <ul className="list-disc space-y-1 pl-4">
              {report.review_reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            {report.uncertain_findings.length > 0 && (
              <p className="mt-2 text-xs">
                Uncertain:{' '}
                {report.uncertain_findings
                  .map((finding) => `${finding.label} (${Math.round(finding.score * 100)}%)`)
                  .join(', ')}
              </p>
            )}
          </Alert>
        )}
        <Alert tone="info" title="Automated detection has limits">
          {report.limitations_notice}
        </Alert>
      </div>
    </Card>
  )
}
