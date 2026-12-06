"""
Tests for POST /api/transcripts/analyze.

The real OpenAI call is replaced by a fake that records what it was called
with. That lets us prove the most important rule: text containing sensitive
information NEVER reaches OpenAI. No API key or network is needed.
"""

import logging

import httpx
import openai
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import ConversationAnalysis

ANALYZE_URL = "/api/transcripts/analyze"
SCAN_URL = "/api/transcripts/scan"

client = TestClient(app, raise_server_exceptions=False)

FAKE_ANALYSIS = ConversationAnalysis(
    resolution_status="Unresolved",
    issue_category="Payout",
    failure_category="Missing data access",
    failure_reason="Missing access to merchant payout information.",
    what_went_wrong="The AI could not retrieve payout records.",
    missing_information="Access to payout records and payout status.",
    suggested_improvement="Give the AI agent read access to payout records.",
    recommended_action="Escalate to human support.",
    escalation_required=True,
    conversation_summary="A merchant asked about a missing payout.",
)


@pytest.fixture
def fake_openai(monkeypatch):
    """Replace the OpenAI call; returns the list of texts it was called with."""
    calls: list[str] = []

    def fake_analyze(text: str) -> ConversationAnalysis:
        calls.append(text)
        return FAKE_ANALYSIS

    monkeypatch.setattr("app.routes.transcripts.analyze_transcript", fake_analyze)
    return calls


# --- Clean text is analyzed ------------------------------------------------------

def test_anonymized_text_is_sent_and_analysis_returned(fake_openai):
    text = "Customer: My name is <PERSON>, merchant <MERCHANT_ID>.\nAI Agent: I cannot help."
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": text})

    assert response.status_code == 200
    assert response.json() == FAKE_ANALYSIS.model_dump()
    assert fake_openai == [text]  # sent exactly once, unchanged


def test_scan_output_always_passes_the_guard(fake_openai):
    # The normal flow: whatever /scan returns must be accepted by /analyze.
    raw = (
        "Customer: I'm Mette Hansen, MID-48213, IBAN DK5000400440116243.\n"
        "Customer: CPR 290201-4321, card 4111 1111 1111 1112, call +45 22 33 44 55.\n"
        "Customer: I'm at Vesterbrogade 45, 1620 København V."
    )
    anonymized = client.post(SCAN_URL, json={"transcript": raw}).json()["anonymized_text"]

    response = client.post(ANALYZE_URL, json={"anonymized_transcript": anonymized})

    assert response.status_code == 200
    assert fake_openai == [anonymized]


# --- Raw or partly anonymized text is blocked --------------------------------------

@pytest.mark.parametrize(
    "text, secret",
    [
        ("Customer: My name is John Smith.", "John Smith"),
        ("Customer: Email me at john@gmail.com", "john@gmail.com"),
        ("Customer: IBAN DK5000400440116243", "DK5000400440116243"),
        ("Customer: My CPR is 010190-1234", "010190-1234"),
        ("Customer: Merchant MID-48213 has an issue", "MID-48213"),
        ("Customer: Terminal TERM-1024 is down", "TERM-1024"),
        ("Customer: Order 556677 is missing", "556677"),  # uncertain also blocks
        # Partly anonymized: one item left behind.
        ("Customer: I'm <PERSON>, email <EMAIL_ADDRESS>, phone +45 22 33 44 55", "22 33 44 55"),
        # Regression (found in browser testing): email glued to the next word.
        ("Customer: lars.nielsen@example.comCustomer: hi", "lars.nielsen"),
        # A name disguised as a label must not slip through.
        ("Customer: Hi, I am <John Smith>", "John Smith"),
    ],
)
def test_sensitive_text_is_blocked_before_openai(fake_openai, text, secret):
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": text})

    assert response.status_code == 422
    assert "not sent for analysis" in response.json()["detail"]
    assert secret not in response.text  # the error names types, never values
    assert fake_openai == []  # OpenAI was NOT called


def test_guard_failure_blocks_analysis(fake_openai, monkeypatch):
    def broken_guard(text):
        raise RuntimeError("scanner crashed")

    monkeypatch.setattr("app.routes.transcripts.find_remaining_sensitive_data", broken_guard)
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": "Customer: hello"})

    assert response.status_code == 500
    assert "not sent" in response.json()["detail"]
    assert fake_openai == []


def test_blocked_request_logs_no_values(fake_openai, caplog):
    with caplog.at_level(logging.DEBUG):
        client.post(ANALYZE_URL, json={"anonymized_transcript": "Email john@gmail.com"})
    assert "john@gmail.com" not in caplog.text


# --- Configuration and OpenAI errors -------------------------------------------------

def test_missing_configuration_returns_503(monkeypatch):
    monkeypatch.setattr("app.analysis.openai_client.get_openai_api_key", lambda: None)
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": "Customer: hello"})

    assert response.status_code == 503
    assert "OPENAI_API_KEY" in response.json()["detail"]


def test_openai_error_returns_generic_502(monkeypatch):
    def failing_analyze(text):
        raise openai.APIConnectionError(request=httpx.Request("POST", "https://api.openai.com"))

    monkeypatch.setattr("app.routes.transcripts.analyze_transcript", failing_analyze)
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": "Customer: hello"})

    assert response.status_code == 502
    assert response.json()["detail"] == "The analysis service failed. Please try again."


def test_empty_transcript_is_rejected(fake_openai):
    response = client.post(ANALYZE_URL, json={"anonymized_transcript": ""})
    assert response.status_code == 422
    assert fake_openai == []
