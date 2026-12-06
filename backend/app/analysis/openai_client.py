"""
The only place in the backend that talks to OpenAI.

It must only ever be called with text that has passed the privacy guard
(see routes/transcripts.py).
"""

from openai import OpenAI

from app.analysis.prompt import SYSTEM_PROMPT, build_user_message
from app.config import get_openai_api_key, get_openai_model
from app.schemas import ConversationAnalysis


class AnalysisNotConfiguredError(Exception):
    """The API key or model is missing from the environment."""


class AnalysisFailedError(Exception):
    """OpenAI could not produce a valid analysis."""


def analyze_transcript(anonymized_transcript: str) -> ConversationAnalysis:
    api_key = get_openai_api_key()
    model = get_openai_model()
    if not api_key or not model:
        raise AnalysisNotConfiguredError()

    # timeout: don't let a slow request hang the UI forever.
    # max_retries: the SDK retries temporary errors (e.g. rate limits) itself.
    client = OpenAI(api_key=api_key, timeout=60, max_retries=2)

    response = client.responses.parse(
        model=model,
        instructions=SYSTEM_PROMPT,
        input=build_user_message(anonymized_transcript),
        # Structured Outputs: the SDK turns our Pydantic model into a JSON
        # schema, and the model's answer is validated against it.
        text_format=ConversationAnalysis,
        # Don't store the response for later retrieval via the API/dashboard.
        # Note: this does not override OpenAI's own data retention policies
        # (e.g. abuse monitoring), which is another reason to anonymize first.
        store=False,
    )

    analysis = response.output_parsed
    if analysis is None:  # e.g. the model refused or the output was cut off
        raise AnalysisFailedError()
    return analysis
