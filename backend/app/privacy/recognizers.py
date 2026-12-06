r"""
Custom Presidio recognizers for identifiers that Presidio does not detect
out of the box.

How a PatternRecognizer works:
  1. A regex finds candidate text.
  2. Each match gets the pattern's base `score` (0.0 - 1.0).
  3. If one of the `context` words appears near the match, Presidio raises
     the score (by +0.35 by default). This is how we tell "account 12345678"
     apart from a random number.
  4. `validate_result()` can reject a match (return False) or keep it
     unchanged (return None).

Number patterns use (?<!\d) and (?!\d) ("no digit directly before/after")
instead of \b (word boundary). With \b, a number glued to the next word, as
in "150385-2345Customer:", would only be partly matched and partly leak.
"""

import re
from datetime import date

from presidio_analyzer import Pattern, PatternRecognizer
from presidio_analyzer.predefined_recognizers import PhoneRecognizer

# Presidio matches regexes case-insensitively by default. For patterns where
# capital letters matter (IBAN country codes, street names) we use these flags
# instead, so that e.g. [A-Z] does not also match lowercase words.
CASE_SENSITIVE = re.MULTILINE | re.DOTALL


# --- Danish CPR number -------------------------------------------------------

def cpr_birth_date(cpr: str) -> date | None:
    """
    Return the birth date encoded in a CPR number, or None if it is not a
    real calendar date.

    A CPR number is DDMMYY-SSSS. The first digit of SSSS tells us the century:
      0-3       -> 1900s
      4 or 9    -> 2000s if YY <= 36, otherwise 1900s
      5-8       -> 2000s if YY <= 57, otherwise 1800s

    We do NOT check the old "modulus 11" checksum: since 2007 Denmark issues
    valid CPR numbers that fail it, so requiring it would miss real numbers.
    """
    digits = cpr.replace("-", "")
    if len(digits) != 10 or not digits.isdigit():
        return None

    day, month, yy = int(digits[0:2]), int(digits[2:4]), int(digits[4:6])
    century_digit = int(digits[6])

    if century_digit <= 3:
        century = 1900
    elif century_digit in (4, 9):
        century = 2000 if yy <= 36 else 1900
    else:  # 5, 6, 7, 8
        century = 2000 if yy <= 57 else 1800

    try:
        return date(century + yy, month, day)
    except ValueError:  # e.g. 31 February
        return None


class DanishCprRecognizer(PatternRecognizer):
    def __init__(self):
        super().__init__(
            supported_entity="DK_CPR",
            patterns=[
                # With hyphen (010190-1234): a fairly distinctive format.
                Pattern("CPR with hyphen", r"(?<!\d)\d{6}-\d{4}(?!\d)", 0.6),
                # Without hyphen (0101901234): any 10-digit number could match,
                # so it stays "uncertain" (< 0.6) unless a context word like
                # "CPR" is nearby (0.45 + 0.35 = 0.8). 0.45 is chosen so a
                # valid CPR outranks the phone recognizer (0.4).
                Pattern("CPR without hyphen", r"(?<!\d)\d{10}(?!\d)", 0.45),
            ],
            context=["cpr", "cpr-nummer", "personnummer", "civil registration", "personal number"],
        )

    def validate_result(self, pattern_text: str) -> bool | None:
        # Reject matches that are not a real date; keep the score otherwise.
        return None if cpr_birth_date(pattern_text) else False


# --- Payment-industry identifiers --------------------------------------------
# These use fictional formats agreed for this prototype:
#   Merchant ID:  MID-12345
#   Terminal ID:  TERM-1024 (or TID-1024)
#   Account no.:  8-12 plain digits, recognised mainly through context words.

def merchant_id_recognizer() -> PatternRecognizer:
    return PatternRecognizer(
        supported_entity="MERCHANT_ID",
        patterns=[Pattern("MID prefix", r"\bMID[-\s]?\d{4,10}(?!\d)", 0.85)],
        context=["merchant", "merchant id", "mid"],
    )


def terminal_id_recognizer() -> PatternRecognizer:
    return PatternRecognizer(
        supported_entity="TERMINAL_ID",
        patterns=[Pattern("TERM/TID prefix", r"\b(?:TERM|TID)[-\s]?\d{3,10}(?!\d)", 0.85)],
        context=["terminal", "terminal id", "device", "tid"],
    )


def account_number_recognizer() -> PatternRecognizer:
    return PatternRecognizer(
        supported_entity="ACCOUNT_NUMBER",
        # Low base score: only becomes confident when a context word is nearby.
        # 0.3 alone (uncertain) -> 0.65 with a context word (confident).
        patterns=[Pattern("8-12 digits", r"(?<!\d)\d{8,12}(?!\d)", 0.3)],
        context=["account", "acct", "account number", "konto", "kontonummer", "reg"],
    )


def unclassified_number_recognizer() -> PatternRecognizer:
    """
    Safety net for identifiers that no other recognizer claimed. Matches are
    anonymized AND flagged for manual review, because we cannot tell exactly
    what they are.

    This matters for typos: a CPR with an impossible date, an IBAN with a bad
    checksum or a card number that fails the Luhn check is rejected by the
    strict recognizers, but it is still sensitive and must not leak.
    """
    return PatternRecognizer(
        supported_entity="UNCLASSIFIED_NUMBER",
        patterns=[
            Pattern("CPR-like", r"(?<!\d)\d{6}-\d{4}(?!\d)", 0.3),
            Pattern("IBAN-like", r"\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]){10,30}\b", 0.3),
            # One "word" only, so lowercase is safe to allow here.
            Pattern("IBAN-like, no spaces", r"\b[A-Za-z]{2}\d{2}[A-Za-z0-9]{10,30}\b", 0.3),
            Pattern("Card-like", r"(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)", 0.3),
            Pattern("6+ digits", r"(?<!\d)\d{6,}(?!\d)", 0.3),
        ],
        global_regex_flags=CASE_SENSITIVE,
    )


def email_like_recognizer() -> PatternRecognizer:
    """
    Safety net for emails. Presidio's own email recognizer rejects addresses
    whose ending is not a real top-level domain, e.g. when the email is glued
    to the next word: "anna@example.comCustomer:". Anything shaped like
    x@y.z is still hidden here, with a low (uncertain) score.
    """
    return PatternRecognizer(
        supported_entity="EMAIL_ADDRESS",
        patterns=[Pattern("Email-like", r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", 0.5)],
    )


# --- Phone numbers and addresses ---------------------------------------------

def phone_recognizer() -> PhoneRecognizer:
    """Presidio's phone recognizer, with Denmark and Nordic regions added."""
    return PhoneRecognizer(supported_regions=["DK", "SE", "NO", "DE", "UK", "US"])


def address_recognizer() -> PatternRecognizer:
    """
    Simple street addresses in two common formats:
      Danish:  "Vesterbrogade 45, 2. th, 1620 København V"  (street first)
      English: "221B Baker Street"                          (number first)

    Limitation: addresses are very varied. This catches common patterns only.
    spaCy's LOCATION entity also helps with city/country names.
    """
    dk_street = r"[A-ZÆØÅ][a-zæøåé]+(?:vej|gade|allé|alle|stræde|plads|boulevard|torv|vænge)"
    dk_number = r"\s+\d{1,4}[A-Za-z]?"
    dk_floor = r"(?:,\s*\d{1,2}\.?\s*(?:th|tv|mf)\.?)?"
    dk_postcode_city = r"(?:,?\s*\d{4}\s+[A-ZÆØÅ][a-zæøå]+(?:\s+[A-ZÆØÅ]\b)?)?"
    danish = r"\b" + dk_street + dk_number + dk_floor + dk_postcode_city

    english = (
        r"\b\d{1,5}[A-Za-z]?\s+(?:[A-Z][a-z]+\s+){1,3}"
        r"(?:Street|St|Road|Rd|Avenue|Ave|Lane|Ln|Drive|Dr|Way|Boulevard|Blvd)\b"
    )
    return PatternRecognizer(
        supported_entity="ADDRESS",
        patterns=[
            Pattern("Danish street address", danish, 0.7),
            Pattern("English street address", english, 0.7),
        ],
        context=["address", "adresse", "live", "located"],
        global_regex_flags=CASE_SENSITIVE,
    )
