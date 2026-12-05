import logging

from fastapi import APIRouter, HTTPException

from app.privacy.report import build_scan_response
from app.privacy.scanner import scan_text
from app.schemas import ScanRequest, ScanResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/transcripts", tags=["transcripts"])


# A plain `def` (not `async def`) is deliberate: Presidio is CPU-heavy and
# synchronous. FastAPI runs plain `def` endpoints in a worker thread, so a
# long scan does not block other requests.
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
