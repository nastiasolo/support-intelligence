"""
Turns raw detections into a privacy report the frontend can show.

The report never contains the original sensitive values: only entity types,
counts and confidence scores.
"""

from collections import Counter

from app.privacy.scanner import Detection, ScanResult
from app.schemas import EntityCount, PrivacyReport, ScanResponse, UncertainFinding

# Human-readable names for the Privacy Review screen.
ENTITY_LABELS = {
    "PERSON": "Personal name",
    "EMAIL_ADDRESS": "Email address",
    "PHONE_NUMBER": "Phone number",
    "IBAN_CODE": "IBAN",
    "CREDIT_CARD": "Credit card number",
    "LOCATION": "Location",
    "ADDRESS": "Physical address",
    "DK_CPR": "Danish CPR number",
    "MERCHANT_ID": "Merchant ID",
    "TERMINAL_ID": "Terminal ID",
    "ACCOUNT_NUMBER": "Account number",
    "UNCLASSIFIED_NUMBER": "Unidentified number",
}

LIMITATIONS_NOTICE = (
    "Automated detection is not perfect. It can miss names, unusual identifier "
    "formats, misspellings and information in other languages. Read the "
    "anonymized transcript carefully before confirming."
)


def _count_by_type(detections: list[Detection]) -> list[EntityCount]:
    counts = Counter(d.entity_type for d in detections)
    return [
        EntityCount(entity_type=entity, label=ENTITY_LABELS.get(entity, entity), count=count)
        for entity, count in counts.most_common()
    ]


def _uncertain_findings(detections: list[Detection]) -> list[UncertainFinding]:
    return [
        UncertainFinding(
            entity_type=d.entity_type,
            label=ENTITY_LABELS.get(d.entity_type, d.entity_type),
            score=d.score,
        )
        for d in detections
        if d.is_uncertain
    ]


def _review_reasons(detections: list[Detection], uncertain: list[UncertainFinding]) -> list[str]:
    reasons = []
    if not detections:
        # No findings does NOT mean the text is safe.
        reasons.append(
            "No sensitive information was detected. This does not guarantee the "
            "transcript is safe - please read it carefully."
        )
    if uncertain:
        reasons.append(
            f"{len(uncertain)} item(s) were detected with low confidence or could not be "
            "classified. They have been anonymized, but please check the text for "
            "anything else that was missed."
        )
    return reasons


def build_scan_response(result: ScanResult) -> ScanResponse:
    uncertain = _uncertain_findings(result.detections)
    reasons = _review_reasons(result.detections, uncertain)

    report = PrivacyReport(
        total_detected=len(result.detections),
        entities=_count_by_type(result.detections),
        uncertain_findings=uncertain,
        requires_manual_review=bool(reasons),
        review_reasons=reasons,
        limitations_notice=LIMITATIONS_NOTICE,
    )
    return ScanResponse(anonymized_text=result.anonymized_text, privacy_report=report)
