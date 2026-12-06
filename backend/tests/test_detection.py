"""
Tests for scan_text(): is each kind of sensitive data detected, labelled
correctly and removed from the output?

All values are synthetic. The first test run loads the spaCy model, which
takes a few seconds; after that it is cached.
"""

import pytest

from app.privacy.scanner import scan_text


def detected_types(text: str) -> list[str]:
    return [d.entity_type for d in scan_text(text).detections]


# --- Each entity type is detected and removed --------------------------------

@pytest.mark.parametrize(
    "text, secret, expected_type",
    [
        # Names
        ("Customer: My name is John Smith.", "John Smith", "PERSON"),
        ("AI Agent: Hello Lars Nielsen, how can I help?", "Lars Nielsen", "PERSON"),
        # Emails
        ("My email is john@gmail.com.", "john@gmail.com", "EMAIL_ADDRESS"),
        ("Write to anna.k+test@example.dk", "anna.k+test@example.dk", "EMAIL_ADDRESS"),
        # Phone numbers (Danish formats)
        ("Call me on phone +45 20 12 34 56.", "20 12 34 56", "PHONE_NUMBER"),
        ("My mobile is +4522334455.", "22334455", "PHONE_NUMBER"),
        # IBANs (valid checksums)
        ("My IBAN is DK5000400440116243.", "DK5000400440116243", "IBAN_CODE"),
        ("IBAN: DK50 0040 0440 1162 43", "0440 1162", "IBAN_CODE"),
        ("Pay to GB82WEST12345698765432", "GB82WEST12345698765432", "IBAN_CODE"),
        # Credit card (standard test number, passes Luhn)
        ("Card number 4111 1111 1111 1111", "4111 1111 1111 1111", "CREDIT_CARD"),
        # Danish CPR
        ("My CPR is 010190-1234.", "010190-1234", "DK_CPR"),
        ("CPR number 0101901234", "0101901234", "DK_CPR"),
        # Custom payment identifiers
        ("Merchant ID MID-48213.", "MID-48213", "MERCHANT_ID"),
        ("My terminal ID is TERM-1024.", "TERM-1024", "TERMINAL_ID"),
        ("Terminal TERM 1024 is offline.", "TERM 1024", "TERMINAL_ID"),
        ("The device TID-998 rebooted.", "TID-998", "TERMINAL_ID"),
        ("My account number is 12345678.", "12345678", "ACCOUNT_NUMBER"),
        ("Kontonummer: 9876543210", "9876543210", "ACCOUNT_NUMBER"),
        # Addresses
        ("I live at Vesterbrogade 45, 2. th, 1620 København V", "Vesterbrogade 45", "ADDRESS"),
        ("Ship it to 221B Baker Street please", "221B Baker Street", "ADDRESS"),
    ],
)
def test_sensitive_value_is_detected_and_removed(text, secret, expected_type):
    result = scan_text(text)

    assert expected_type in [d.entity_type for d in result.detections]
    assert secret not in result.anonymized_text
    assert f"<{expected_type}>" in result.anonymized_text


# --- Typos and invalid values must still not leak ----------------------------
# Strict recognizers reject these (bad date / checksum), but the value is
# still sensitive. The safety net hides it and marks it as uncertain.

@pytest.mark.parametrize(
    "text, secret",
    [
        ("CPR: 310290-1234", "310290-1234"),                       # 31 February
        ("CPR: 290201-4321", "4321"),                              # no partial leak
        ("IBAN DK5000400440116244 typo", "DK5000400440116244"),    # bad checksum
        ("iban dk5000400440116244", "dk5000400440116244"),         # lowercase
        ("Card 4111 1111 1111 1112", "4111 1111 1111 1112"),       # fails Luhn
        ("Order reference 556677", "556677"),                      # unknown number
        # Email glued to the next word: the ending is not a real domain.
        ("my email is lars.nielsen@example.comCustomer: hi", "lars.nielsen@example"),
    ],
)
def test_invalid_or_unknown_identifiers_are_still_hidden(text, secret):
    result = scan_text(text)

    assert secret not in result.anonymized_text
    assert result.detections, "expected at least one detection"
    assert all(d.is_uncertain for d in result.detections)


# Regression (found in Stage 7 browser testing): numbers glued to the next
# word, e.g. when a transcript is pasted without line breaks.
@pytest.mark.parametrize(
    "text, secret, expected_type",
    [
        ("my CPR is 150385-2345Customer: hi", "2345", "DK_CPR"),
        ("account number 12345678Thanks", "12345678", "ACCOUNT_NUMBER"),
        ("terminal TERM-1024Customer: ok", "1024", "TERMINAL_ID"),
        ("merchant MID-48213AI Agent: ok", "48213", "MERCHANT_ID"),
        ("ref 556677Customer: ok", "556677", "UNCLASSIFIED_NUMBER"),
    ],
)
def test_numbers_glued_to_next_word_are_fully_hidden(text, secret, expected_type):
    result = scan_text(text)
    assert secret not in result.anonymized_text
    assert result.detections[0].entity_type == expected_type


def test_safety_net_does_not_swallow_neighbouring_words():
    result = scan_text("IBAN DK5000400440116244 typo")
    assert result.anonymized_text == "IBAN <UNCLASSIFIED_NUMBER> typo"


# --- Confidence and context words --------------------------------------------

def test_context_word_makes_account_number_confident():
    with_context = scan_text("My account number is 12345678.").detections
    assert with_context[0].entity_type == "ACCOUNT_NUMBER"
    assert not with_context[0].is_uncertain


def test_bare_number_without_context_is_uncertain():
    detections = scan_text("The value was 12345678.").detections
    assert len(detections) == 1
    assert detections[0].is_uncertain


# --- Things that must NOT be anonymized --------------------------------------
# Over-redaction would make the transcript useless for analysis.

@pytest.mark.parametrize(
    "text",
    [
        "Customer: I haven't received my payout.",
        "AI Agent: Sorry, I cannot help with this.",
        "Payout of 1500 DKK on 3 March 2026 was late.",
        "Invoice 2026 is overdue by 14 days.",
        "Can you try 1 more way to fix it?",
    ],
)
def test_ordinary_text_is_left_unchanged(text):
    result = scan_text(text)
    assert result.anonymized_text == text
    assert result.detections == []


# --- Overlaps and line boundaries ---------------------------------------------

def test_partially_overlapping_detections_are_merged_not_dropped():
    # Regression: spaCy tags "København V." as a PERSON, overlapping the end of
    # the ADDRESS match. Dropping the lower-scoring ADDRESS leaked the street.
    result = scan_text("Customer: I'm at Vesterbrogade 45, 1620 København V.")
    assert "Vesterbrogade" not in result.anonymized_text
    assert "1620" not in result.anonymized_text
    assert len(result.detections) == 1
    assert result.detections[0].entity_type == "ADDRESS"


def test_detections_never_cross_line_breaks():
    # Regression: "København V.\nAI" was read as one name, swallowing the next
    # speaker label.
    text = "Customer: I'm at Vesterbrogade 45, 1620 København V.\nAI Agent: Please restart."
    result = scan_text(text)
    assert result.anonymized_text.endswith("\nAI Agent: Please restart.")


def test_merge_overlaps_covers_the_union_of_all_spans():
    from presidio_analyzer import RecognizerResult

    from app.privacy.scanner import merge_overlaps

    results = [
        RecognizerResult("ADDRESS", 0, 20, 0.7),
        RecognizerResult("PERSON", 15, 30, 0.85),  # overlaps the end
        RecognizerResult("EMAIL_ADDRESS", 40, 50, 1.0),  # separate
    ]
    merged = merge_overlaps(results)

    assert [(r.entity_type, r.start, r.end) for r in merged] == [
        ("ADDRESS", 0, 30),  # wider span wins the label, union is hidden
        ("EMAIL_ADDRESS", 40, 50),
    ]


# --- A full transcript --------------------------------------------------------

FULL_TRANSCRIPT = """\
Customer: Hi, my name is Mette Hansen and my terminal TERM-2048 won't connect.
AI Agent: I'm sorry to hear that. Can you share your merchant ID?
Customer: It's MID-77120. You can also email me at mette.hansen@example.com
or call +45 22 33 44 55. My CPR is 150385-2345.
Customer: Payouts go to DK5000400440116243.
"""

FULL_TRANSCRIPT_SECRETS = [
    "Mette Hansen", "TERM-2048", "MID-77120", "mette.hansen@example.com",
    "22 33 44 55", "150385-2345", "DK5000400440116243",
]


def test_full_transcript_leaks_nothing():
    result = scan_text(FULL_TRANSCRIPT)
    for secret in FULL_TRANSCRIPT_SECRETS:
        assert secret not in result.anonymized_text, f"leaked: {secret}"


def test_full_transcript_keeps_speaker_labels():
    result = scan_text(FULL_TRANSCRIPT)
    assert result.anonymized_text.count("Customer:") == 3
    assert "AI Agent:" in result.anonymized_text
