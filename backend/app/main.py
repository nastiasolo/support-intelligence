import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.privacy.scanner import get_analyzer
from app.routes import transcripts

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the spaCy model at startup instead of on the first request.
    # If the model is missing, the server fails to start with a clear error.
    get_analyzer()
    logger.info("Privacy scanner loaded")
    yield


app = FastAPI(title="AI Support Call Analyzer API", lifespan=lifespan)
app.include_router(transcripts.router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """
    FastAPI's default validation error includes the submitted value ("input")
    in the response. For us that could be a raw transcript, so we return only
    the field name and the reason.
    """
    errors = [
        {"field": ".".join(str(part) for part in err["loc"][1:]), "message": err["msg"]}
        for err in exc.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": "Invalid request", "errors": errors})


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception):
    logger.error("Unexpected error (%s) on %s", type(exc).__name__, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}
