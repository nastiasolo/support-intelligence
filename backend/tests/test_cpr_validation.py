"""
Unit tests for the CPR date check. These are fast: no spaCy model needed.
All CPR numbers here are synthetic.
"""

from datetime import date

import pytest

from app.privacy.recognizers import cpr_birth_date


@pytest.mark.parametrize(
    "cpr, expected",
    [
        ("010190-1234", date(1990, 1, 1)),   # century digit 1 -> 1900s
        ("0101901234", date(1990, 1, 1)),    # same without hyphen
        ("150305-4123", date(2005, 3, 15)),  # digit 4, YY <= 36 -> 2000s
        ("150350-4123", date(1950, 3, 15)),  # digit 4, YY > 36 -> 1900s
        ("010110-9123", date(2010, 1, 1)),   # digit 9 behaves like 4
        ("010150-5123", date(2050, 1, 1)),   # digit 5-8, YY <= 57 -> 2000s
        ("010160-5123", date(1860, 1, 1)),   # digit 5-8, YY > 57 -> 1800s
        ("290200-4321", date(2000, 2, 29)),  # leap day in a leap year
    ],
)
def test_valid_cpr_dates(cpr, expected):
    assert cpr_birth_date(cpr) == expected


@pytest.mark.parametrize(
    "cpr",
    [
        "310290-1234",  # 31 February
        "290201-4321",  # 29 Feb 2001 (not a leap year)
        "001090-1234",  # day 0
        "011390-1234",  # month 13
        "320190-1234",  # day 32
        "12345-6789",   # wrong length
        "abcdef-ghij",  # not digits
    ],
)
def test_invalid_cpr_dates(cpr):
    assert cpr_birth_date(cpr) is None


def test_checksum_is_not_required():
    # 010190-1234 fails the old modulus-11 check, but since 2007 such numbers
    # can be real. We must still treat it as a CPR number.
    assert cpr_birth_date("010190-1234") is not None
