"""
Tests for POST /api/transcripts/scan, including failure cases.

The most important property: no response body and no log line may ever
contain the original sensitive values.
"""

import logging

import pytest
from fastapi.testclient import TestClient

from app.main import app

SCAN_URL = "/api/transcripts/scan"

# raise_server_exceptions=False makes the client return the 500 response
# (like a real browser would get) instead of re-raising the exception.
client = TestClient(app, raise_server_exceptions=False)

EXAMPLE = (
    "My name is John Smith. My email is john@gmail.com.\n"
    "My IBAN is DK5000400440116243.\n"
    "My terminal ID is TERM-1024."
)
EXAMPLE_SECRETS = ["John Smith", "john@gmail.com", "DK5000400440116243", "TERM-1024"]


def counts_by_type(body: dict) -> dict[str, int]:
    return {e["entity_type"]: e["count"] for e in body["privacy_report"]["entities"]}


# --- Successful scans ---------------------------------------------------------

def test_scan_returns_anonymized_text_and_report():
    response = client.post(SCAN_URL, json={"transcript": EXAMPLE})

    assert response.status_code == 200
    body = response.json()
    assert body["anonymized_text"] == (
        "My name is <PERSON>. My email is <EMAIL_ADDRESS>.\n"
        "My IBAN is <IBAN_CODE>.\n"
        "My terminal ID is <TERMINAL_ID>."
    )
    assert counts_by_type(body) == {
        "PERSON": 1, "EMAIL_ADDRESS": 1, "IBAN_CODE": 1, "TERMINAL_ID": 1,
    }
    assert body["privacy_report"]["total_detected"] == 4
    assert body["privacy_report"]["limitations_notice"]


def test_response_never_contains_original_values():
    response = client.post(SCAN_URL, json={"transcript": EXAMPLE})
    raw_body = response.text  # the whole JSON, as sent over the network
    for secret in EXAMPLE_SECRETS:
        assert secret not in raw_body


def test_counts_multiple_entities_of_same_type():
    text = "Emails: a.one@example.com and b.two@example.com. Name: Sofie Jensen and Peter Holm."
    body = client.post(SCAN_URL, json={"transcript": text}).json()
    counts = counts_by_type(body)
    assert counts["EMAIL_ADDRESS"] == 2
    assert counts["PERSON"] == 2


# --- Manual review flags -------------------------------------------------------

def test_no_detections_still_requires_manual_review():
    body = client.post(SCAN_URL, json={"transcript": "I have not received my payout."}).json()
    report = body["privacy_report"]

    assert report["total_detected"] == 0
    assert report["requires_manual_review"] is True
    assert "does not guarantee" in report["review_reasons"][0]


def test_uncertain_detection_requires_manual_review():
    body = client.post(SCAN_URL, json={"transcript": "Order reference 556677"}).json()
    report = body["privacy_report"]

    assert report["requires_manual_review"] is True
    assert report["uncertain_findings"][0]["entity_type"] == "UNCLASSIFIED_NUMBER"


def test_confident_detections_do_not_require_manual_review():
    body = client.post(SCAN_URL, json={"transcript": EXAMPLE}).json()
    assert body["privacy_report"]["requires_manual_review"] is False


# --- Invalid input ---------------------------------------------------------------

def test_empty_transcript_is_rejected():
    response = client.post(SCAN_URL, json={"transcript": ""})
    assert response.status_code == 422


def test_missing_field_is_rejected():
    response = client.post(SCAN_URL, json={"text": "hello"})
    assert response.status_code == 422


def test_validation_error_does_not_echo_transcript():
    # FastAPI's default 422 response would include the input. Ours must not.
    too_long = "My email is secret.person@example.com. " * 1000
    response = client.post(SCAN_URL, json={"transcript": too_long})

    assert response.status_code == 422
    assert "secret.person@example.com" not in response.text


# --- Scanner failure ----------------------------------------------------------------

def test_scanner_failure_blocks_and_does_not_leak(monkeypatch, caplog):
    """
    If Presidio crashes, the endpoint must return an error (never the
    original text), and neither the response nor the logs may contain the
    transcript - even if the exception message itself contains it.
    """
    def broken_scan(text):
        raise RuntimeError(f"boom while processing: {text}")

    # Replace scan_text inside the route module for this test only.
    monkeypatch.setattr("app.routes.transcripts.scan_text", broken_scan)

    with caplog.at_level(logging.DEBUG):
        response = client.post(SCAN_URL, json={"transcript": EXAMPLE})

    assert response.status_code == 500
    assert "blocked" in response.json()["detail"]
    for secret in EXAMPLE_SECRETS:
        assert secret not in response.text
        assert secret not in caplog.text


def test_successful_scan_logs_no_transcript(caplog):
    with caplog.at_level(logging.DEBUG):
        client.post(SCAN_URL, json={"transcript": EXAMPLE})
    for secret in EXAMPLE_SECRETS:
        assert secret not in caplog.text
