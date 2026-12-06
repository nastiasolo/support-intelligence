// These types mirror the Pydantic models in backend/app/schemas.py.
// If you change one side, change the other too.

export interface EntityCount {
  entity_type: string // e.g. "EMAIL_ADDRESS"
  label: string // e.g. "Email address"
  count: number
}

export interface UncertainFinding {
  entity_type: string
  label: string
  score: number
}

export interface PrivacyReport {
  total_detected: number
  entities: EntityCount[]
  uncertain_findings: UncertainFinding[]
  requires_manual_review: boolean
  review_reasons: string[]
  limitations_notice: string
}

export interface ScanResponse {
  anonymized_text: string
  privacy_report: PrivacyReport
}

export type ResolutionStatus = 'Resolved' | 'Unresolved' | 'Partially Resolved'
export type IssueCategory = 'Payout' | 'Terminal' | 'Transaction' | 'Invoice' | 'Other'
export type FailureCategory =
  | 'Missing data access'
  | 'Missing action capability'
  | 'Knowledge gap'
  | 'No escalation path'
  | 'Misunderstood request'
  | 'Repetitive or generic answers'
  | 'None'

// Mirrors ConversationAnalysis in backend/app/schemas.py.
export interface ConversationAnalysis {
  resolution_status: ResolutionStatus
  issue_category: IssueCategory
  failure_category: FailureCategory
  failure_reason: string
  what_went_wrong: string
  missing_information: string
  suggested_improvement: string
  recommended_action: string
  escalation_required: boolean
  conversation_summary: string
}

/** One analyzed conversation in this session's history (kept in memory only). */
export interface AnalyzedConversation {
  id: string
  analyzedAt: string // ISO date string
  analysis: ConversationAnalysis
  anonymizedText: string // never the original transcript
}

export type PageId = 'dashboard' | 'analyzer' | 'history'
