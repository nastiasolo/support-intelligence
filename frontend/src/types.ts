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

export type PageId = 'dashboard' | 'analyzer' | 'history'
