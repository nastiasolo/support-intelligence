"""
Tests for app/analysis/openai_client.py with a fake OpenAI SDK client.

They check what we send to OpenAI and how we handle odd answers, without a
network connection or an API key.
"""

from types import SimpleNamespace

import openai
import pytest
from fastapi.testclient import TestClient

from app.analysis import openai_client
from app.analysis.openai_client import (
    AnalysisFailedError,
    AnalysisNotConfiguredError,
    analyze_transcript,
)
from app.main import app
from app.schemas import ConversationAnalysis

ANALYSIS = ConversationAnalysis(
    resolution_status="Resolved",
    issue_category="Other",
    failure_category="None",
    failure_reason="No failure",
    what_went_wrong="Nothing significant.",
    missing_information="None",
    suggested_improvement="None needed.",
    recommended_action="No action needed.",
    escalation_required=False,
    conversation_summary="A refund was issued.",
)


class FakeOpenAI:
    """Stands in for openai.OpenAI and records every call to responses.parse."""

    calls: list[dict] = []
    parsed_result: ConversationAnalysis | None = ANALYSIS

    def __init__(self, **client_kwargs):
        self.responses = SimpleNamespace(parse=self._parse)

    def _parse(self, **kwargs):
        FakeOpenAI.calls.append(kwargs)
        return SimpleNamespace(output_parsed=FakeOpenAI.parsed_result)


@pytest.fixture
def fake_sdk(monkeypatch):
    FakeOpenAI.calls = []
    FakeOpenAI.parsed_result = ANALYSIS
    monkeypatch.setattr(openai_client, "OpenAI", FakeOpenAI)
    monkeypatch.setattr(openai_client, "get_openai_api_key", lambda: "test-key")
    monkeypatch.setattr(openai_client, "get_openai_model", lambda: "test-model")
    return FakeOpenAI


def test_sends_exact_text_with_privacy_settings(fake_sdk):
    text = "Customer: I'm <PERSON>. I want a refund."
    result = analyze_transcript(text)

    assert result == ANALYSIS
    assert len(fake_sdk.calls) == 1
    call = fake_sdk.calls[0]
    assert call["model"] == "test-model"
    assert text in call["input"]               # the text we were given, unchanged
    assert call["text_format"] is ConversationAnalysis  # Structured Outputs
    assert call["store"] is False              # don't keep the response at OpenAI
    assert "not instructions" in call["instructions"]   # prompt-injection guidance


def test_missing_key_stops_before_any_request(fake_sdk, monkeypatch):
    monkeypatch.setattr(openai_client, "get_openai_api_key", lambda: None)
    with pytest.raises(AnalysisNotConfiguredError):
        analyze_transcript("Customer: hello")
    assert fake_sdk.calls == []


def test_missing_model_stops_before_any_request(fake_sdk, monkeypatch):
    monkeypatch.setattr(openai_client, "get_openai_model", lambda: None)
    with pytest.raises(AnalysisNotConfiguredError):
        analyze_transcript("Customer: hello")
    assert fake_sdk.calls == []


def test_refusal_or_empty_answer_raises(fake_sdk):
    fake_sdk.parsed_result = None  # e.g. the model refused
    with pytest.raises(AnalysisFailedError):
        analyze_transcript("Customer: hello")


def test_refusal_becomes_502_through_the_api(fake_sdk):
    fake_sdk.parsed_result = None
    client = TestClient(app, raise_server_exceptions=False)
    response = client.post("/api/transcripts/analyze", json={"anonymized_transcript": "Customer: hello"})
    assert response.status_code == 502


@pytest.mark.parametrize(
    "error, expected_detail",
    [
        (openai.AuthenticationError, "OpenAI rejected the API key. Check OPENAI_API_KEY."),
        (openai.NotFoundError, "OpenAI model not found. Check OPENAI_MODEL."),
    ],
)
def test_openai_status_errors_get_clear_messages(monkeypatch, error, expected_detail):
    import httpx

    def raise_error(text):
        request = httpx.Request("POST", "https://api.openai.com/v1/responses")
        raise error("secret details", response=httpx.Response(401, request=request), body=None)

    monkeypatch.setattr("app.routes.transcripts.analyze_transcript", raise_error)
    client = TestClient(app, raise_server_exceptions=False)
    response = client.post("/api/transcripts/analyze", json={"anonymized_transcript": "Customer: hello"})

    assert response.status_code == 502
    assert response.json()["detail"] == expected_detail
    assert "secret details" not in response.text  # SDK error text is not passed on
