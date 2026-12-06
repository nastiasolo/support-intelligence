"""Request and response models (validated automatically by FastAPI/Pydantic)."""

from typing import Literal

from pydantic import BaseModel, Field

MAX_TRANSCRIPT_LENGTH = 20_000  # characters; keeps scans fast and bounded


class ScanRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=MAX_TRANSCRIPT_LENGTH)


class EntityCount(BaseModel):
    entity_type: str  # e.g. "EMAIL_ADDRESS"
    label: str        # e.g. "Email address"
    count: int


class UncertainFinding(BaseModel):
    entity_type: str
    label: str
    score: float


class PrivacyReport(BaseModel):
    total_detected: int
    entities: list[EntityCount]
    uncertain_findings: list[UncertainFinding]
    requires_manual_review: bool
    review_reasons: list[str]
    limitations_notice: str


class ScanResponse(BaseModel):
    anonymized_text: str
    privacy_report: PrivacyReport


# --- Analysis ---------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    anonymized_transcript: str = Field(min_length=1, max_length=MAX_TRANSCRIPT_LENGTH)


# A fixed list of failure types, so failures can be counted on the dashboard.
# (failure_reason is free text, so almost every value would be unique.)
FailureCategory = Literal[
    "Missing data access",
    "Missing action capability",
    "Knowledge gap",
    "No escalation path",
    "Misunderstood request",
    "Repetitive or generic answers",
    "None",
]


class ConversationAnalysis(BaseModel):
    """
    The structured result we ask OpenAI for. This same class is passed to the
    OpenAI SDK as the required output format (Structured Outputs), so the
    model's answer must match these fields and allowed values exactly.
    """

    resolution_status: Literal["Resolved", "Unresolved", "Partially Resolved"]
    issue_category: Literal["Payout", "Terminal", "Transaction", "Invoice", "Other"]
    failure_category: FailureCategory
    failure_reason: str
    what_went_wrong: str
    missing_information: str
    suggested_improvement: str
    recommended_action: str
    escalation_required: bool
    conversation_summary: str
