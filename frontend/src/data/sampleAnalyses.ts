// Synthetic analysis results used to populate the dashboard before (and
// alongside) real analyses from this session. They represent a typical
// mix for an AI support agent at a payments company. No real data.

import type { ConversationAnalysis, FailureCategory, IssueCategory, ResolutionStatus } from '../types'

/**
 * Builds a sample record. Only the fields the dashboard counts are varied;
 * the long text fields get a short placeholder.
 */
function sample(
  resolution_status: ResolutionStatus,
  issue_category: IssueCategory,
  failure_category: FailureCategory,
  failure_reason: string,
): ConversationAnalysis {
  const isResolved = resolution_status === 'Resolved'
  return {
    resolution_status,
    issue_category,
    failure_category,
    failure_reason,
    what_went_wrong: '(sample data)',
    missing_information: '(sample data)',
    suggested_improvement: '(sample data)',
    recommended_action: isResolved ? 'No action needed.' : 'Escalate to human support.',
    escalation_required: !isResolved,
    conversation_summary: '(sample data)',
  }
}

export const sampleAnalyses: ConversationAnalysis[] = [
  sample('Unresolved', 'Payout', 'Missing data access', 'No access to merchant payout records.'),
  sample('Unresolved', 'Payout', 'Missing data access', 'Could not see payout status.'),
  sample('Partially Resolved', 'Payout', 'Knowledge gap', 'Did not know the payout schedule for new merchants.'),
  sample('Unresolved', 'Payout', 'No escalation path', 'No handover to the payouts team.'),
  sample('Resolved', 'Payout', 'None', 'No failure'),
  sample('Unresolved', 'Terminal', 'Repetitive or generic answers', 'Repeated the restart instruction.'),
  sample('Partially Resolved', 'Terminal', 'Knowledge gap', 'Did not know network error codes.'),
  sample('Resolved', 'Terminal', 'None', 'No failure'),
  sample('Resolved', 'Terminal', 'None', 'No failure'),
  sample('Unresolved', 'Transaction', 'Missing action capability', 'Cannot start a dispute.'),
  sample('Unresolved', 'Transaction', 'Missing action capability', 'Cannot block a card or transaction.'),
  sample('Partially Resolved', 'Transaction', 'Missing data access', 'No access to terminal ownership data.'),
  sample('Unresolved', 'Invoice', 'Missing data access', 'No access to incoming payment records.'),
  sample('Resolved', 'Invoice', 'None', 'No failure'),
  sample('Resolved', 'Other', 'None', 'No failure'),
  sample('Unresolved', 'Other', 'Misunderstood request', 'Treated a refund request as a cancellation.'),
]
