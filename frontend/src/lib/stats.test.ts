import { describe, expect, it } from 'vitest'
import type { ConversationAnalysis } from '../types'
import { computeDashboardStats, countBy, formatPercent } from './stats'

function analysis(overrides: Partial<ConversationAnalysis>): ConversationAnalysis {
  return {
    resolution_status: 'Unresolved',
    issue_category: 'Payout',
    failure_category: 'Missing data access',
    failure_reason: 'x',
    what_went_wrong: 'x',
    missing_information: 'x',
    suggested_improvement: 'x',
    recommended_action: 'x',
    escalation_required: true,
    conversation_summary: 'x',
    ...overrides,
  }
}

describe('countBy', () => {
  it('counts values, most common first', () => {
    expect(countBy(['b', 'a', 'b', 'c', 'b', 'a'])).toEqual([
      { label: 'b', count: 3 },
      { label: 'a', count: 2 },
      { label: 'c', count: 1 },
    ])
  })

  it('breaks ties alphabetically so the order is stable', () => {
    expect(countBy(['z', 'a']).map((item) => item.label)).toEqual(['a', 'z'])
  })
})

describe('computeDashboardStats', () => {
  it('returns zeros and no rate for an empty list', () => {
    const stats = computeDashboardStats([])
    expect(stats.total).toBe(0)
    expect(stats.resolutionRate).toBeNull() // not 0% and not NaN
    expect(stats.byCategory).toEqual([])
  })

  it('counts outcomes; partially resolved is not resolved', () => {
    const stats = computeDashboardStats([
      analysis({ resolution_status: 'Resolved', failure_category: 'None', escalation_required: false }),
      analysis({ resolution_status: 'Partially Resolved' }),
      analysis({ resolution_status: 'Unresolved' }),
      analysis({ resolution_status: 'Unresolved' }),
    ])
    expect(stats.total).toBe(4)
    expect(stats.resolved).toBe(1)
    expect(stats.partiallyResolved).toBe(1)
    expect(stats.unresolved).toBe(2)
    expect(stats.escalations).toBe(3)
    expect(stats.resolutionRate).toBe(0.25)
  })

  it('leaves "None" out of the failure types', () => {
    const stats = computeDashboardStats([
      analysis({ failure_category: 'None' }),
      analysis({ failure_category: 'Knowledge gap' }),
    ])
    expect(stats.byFailureCategory).toEqual([{ label: 'Knowledge gap', count: 1 }])
  })

  it('ranks issue categories', () => {
    const stats = computeDashboardStats([
      analysis({ issue_category: 'Terminal' }),
      analysis({ issue_category: 'Payout' }),
      analysis({ issue_category: 'Terminal' }),
    ])
    expect(stats.byCategory[0]).toEqual({ label: 'Terminal', count: 2 })
  })
})

describe('formatPercent', () => {
  it('rounds to a whole percent', () => {
    expect(formatPercent(0.3125)).toBe('31%')
    expect(formatPercent(1)).toBe('100%')
  })
})
