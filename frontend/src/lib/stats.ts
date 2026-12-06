// Pure functions that turn a list of analyses into dashboard numbers.
// No React here, which keeps the maths easy to read and test.

import type { ConversationAnalysis } from '../types'

export interface CountItem {
  label: string
  count: number
}

export interface DashboardStats {
  total: number
  resolved: number
  partiallyResolved: number
  unresolved: number
  escalations: number
  /** Share of conversations fully resolved by the AI (0-1), or null if there are none. */
  resolutionRate: number | null
  byCategory: CountItem[]
  byFailureCategory: CountItem[]
}

/** Count how often each value occurs, most common first. */
export function countBy(values: string[]): CountItem[] {
  const counts = new Map<string, number>()
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

export function computeDashboardStats(analyses: ConversationAnalysis[]): DashboardStats {
  const withStatus = (status: ConversationAnalysis['resolution_status']) =>
    analyses.filter((a) => a.resolution_status === status).length

  const total = analyses.length
  const resolved = withStatus('Resolved')

  return {
    total,
    resolved,
    partiallyResolved: withStatus('Partially Resolved'),
    unresolved: withStatus('Unresolved'),
    escalations: analyses.filter((a) => a.escalation_required).length,
    // "Partially resolved" does not count as resolved by the AI.
    resolutionRate: total > 0 ? resolved / total : null,
    byCategory: countBy(analyses.map((a) => a.issue_category)),
    // Resolved conversations have no failure, so they are left out here.
    byFailureCategory: countBy(
      analyses.map((a) => a.failure_category).filter((category) => category !== 'None'),
    ),
  }
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`
}
