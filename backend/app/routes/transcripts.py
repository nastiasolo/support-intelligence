import logging
from collections import Counter

import openai
from fastapi import APIRouter, HTTPException

from app.analysis.openai_client import (
    AnalysisFailedError,
    AnalysisNotConfiguredError,
    analyze_transcript,
)
from app.privacy.guard import find_remaining_sensitive_data
from app.privacy.report import ENTITY_LABELS, build_scan_response
from app.privacy.scanner import scan_text
from app.schemas import AnalyzeRequest, ConversationAnalysis, ScanRequest, ScanResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/transcripts", tags=["transcripts"])


# A plain `def` (not `async def`) is deliberate: Presidio and the OpenAI SDK
# client used here are synchronous. FastAPI runs plain `def` endpoints in a
# worker thread, so a long scan or analysis does not block other requests.
@router.post("/scan", response_model=ScanResponse)
def scan_transcript(request: ScanRequest) -> ScanResponse:
    """
    Detect and anonymize sensitive information locally.
    This endpoint never calls OpenAI and never stores the transcript.
    """
    try:
        result = scan_text(request.transcript)
    except Exception as exc:
        # Log only the error type, never the message: exception messages
        # can contain fragments of the input text.
        logger.error("Privacy scan failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=500,
            detail="Privacy scan failed. Analysis is blocked until the transcript can be scanned.",
        )

    # Safe to log: counts only, no text.
    logger.info("Privacy scan completed: %d detection(s)", len(result.detections))
    return build_scan_response(result)


@router.post("/analyze", response_model=ConversationAnalysis)
def analyze(request: AnalyzeRequest) -> ConversationAnalysis:
    """
    Analyze an anonymized transcript with OpenAI.

    Step 1 (guard): scan the text again on the server. If ANY sensitive
    information is found, refuse; OpenAI is never called.
    Step 2: send the checked text to OpenAI and return structured analysis.
    """
    text = request.anonymized_transcript

    # --- Step 1: privacy guard ---
    try:
        remaining = find_remaining_sensitive_data(text)
    except Exception as exc:
        logger.error("Privacy guard failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=500,
            detail="Privacy check failed. The transcript was not sent for analysis.",
        )

    if remaining:
        counts = Counter(ENTITY_LABELS.get(d.entity_type, d.entity_type) for d in remaining)
        found = ", ".join(f"{count} × {label}" for label, count in counts.items())
        logger.warning("Analysis blocked by privacy guard: %d detection(s)", len(remaining))
        raise HTTPException(
            status_code=422,
            detail=(
                f"Sensitive information is still present ({found}). "
                "The transcript was not sent for analysis. Anonymize it and try again."
            ),
        )

    # --- Step 2: OpenAI analysis (only reached when the guard passed) ---
    try:
        analysis = analyze_transcript(text)
    except AnalysisNotConfiguredError:
        raise HTTPException(
            status_code=503,
            detail="Analysis is not configured. Set OPENAI_API_KEY and OPENAI_MODEL in backend/.env.",
        )
    except openai.AuthenticationError:
        raise HTTPException(status_code=502, detail="OpenAI rejected the API key. Check OPENAI_API_KEY.")
    except openai.NotFoundError:
        raise HTTPException(status_code=502, detail="OpenAI model not found. Check OPENAI_MODEL.")
    except (openai.OpenAIError, AnalysisFailedError) as exc:
        logger.error("Analysis failed (%s)", type(exc).__name__)
        raise HTTPException(status_code=502, detail="The analysis service failed. Please try again.")

    logger.info("Analysis completed: %s / %s", analysis.issue_category, analysis.resolution_status)
    return analysis
