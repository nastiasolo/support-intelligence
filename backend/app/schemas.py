"""Request and response models (validated automatically by FastAPI/Pydantic)."""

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
