"""
Local PII detection and anonymization with Microsoft Presidio.

Nothing in this module calls an external service: spaCy and all regexes run
on this machine.
"""

import logging
from dataclasses import dataclass
from functools import lru_cache

from presidio_analyzer import AnalyzerEngine, RecognizerResult
from presidio_anonymizer import AnonymizerEngine

from app.privacy import recognizers

# Presidio can log analyzed text at DEBUG level. Keep its loggers quiet so a
# transcript can never end up in our logs by accident.
logging.getLogger("presidio-analyzer").setLevel(logging.WARNING)
logging.getLogger("presidio-anonymizer").setLevel(logging.WARNING)

# The entity types we look for. Anything not in this list (e.g. DATE_TIME,
# URL) is left in the text, because dates and links are useful for analysis.
ENTITIES = [
    # Presidio built-ins
    "PERSON",
    "EMAIL_ADDRESS",
    "PHONE_NUMBER",
    "IBAN_CODE",
    "CREDIT_CARD",
    "LOCATION",
    # Our custom recognizers
    "DK_CPR",
    "MERCHANT_ID",
    "TERMINAL_ID",
    "ACCOUNT_NUMBER",
    "ADDRESS",
    "UNCLASSIFIED_NUMBER",
]

# Words that spaCy sometimes mistakes for names in a transcript.
ALLOW_LIST = ["Customer", "Agent", "AI Agent", "AI", "Support", "Bot"]

# Detections scoring at least MIN_SCORE are anonymized.
# Those below CONFIDENT_SCORE are also flagged for manual review: we redact
# them to be safe, but tell the reviewer we were unsure.
MIN_SCORE = 0.3
CONFIDENT_SCORE = 0.6


@dataclass
class Detection:
    entity_type: str
    score: float

    @property
    def is_uncertain(self) -> bool:
        return self.score < CONFIDENT_SCORE or self.entity_type == "UNCLASSIFIED_NUMBER"


@dataclass
class ScanResult:
    anonymized_text: str
    detections: list[Detection]


@lru_cache(maxsize=1)
def get_analyzer() -> AnalyzerEngine:
    """
    Build the analyzer once and reuse it. Loading the spaCy model takes a few
    seconds and ~1 GB of memory, so we must not do it on every request.
    """
    analyzer = AnalyzerEngine()  # loads en_core_web_lg and default recognizers
    registry = analyzer.registry

    # Replace the default phone recognizer with one that knows Danish numbers.
    registry.remove_recognizer("PhoneRecognizer")
    registry.add_recognizer(recognizers.phone_recognizer())

    registry.add_recognizer(recognizers.DanishCprRecognizer())
    registry.add_recognizer(recognizers.merchant_id_recognizer())
    registry.add_recognizer(recognizers.terminal_id_recognizer())
    registry.add_recognizer(recognizers.account_number_recognizer())
    registry.add_recognizer(recognizers.address_recognizer())
    registry.add_recognizer(recognizers.unclassified_number_recognizer())
    registry.add_recognizer(recognizers.email_like_recognizer())
    return analyzer


@lru_cache(maxsize=1)
def get_anonymizer() -> AnonymizerEngine:
    return AnonymizerEngine()


def _best_label(group: list[RecognizerResult]) -> RecognizerResult:
    """The result covering the most text wins; on a tie, the highest score."""
    return max(group, key=lambda r: (r.end - r.start, r.score))


def merge_overlaps(results: list[RecognizerResult]) -> list[RecognizerResult]:
    """
    Several recognizers often match the same or overlapping text. For example
    "12345678" can match ACCOUNT_NUMBER, PHONE_NUMBER and UNCLASSIFIED_NUMBER,
    and spaCy may tag part of an address as a PERSON.

    Overlapping results are merged into ONE result that covers all of them.
    Every character flagged by any recognizer is therefore hidden; we never
    drop a detection just because another one partly overlaps it.
    """
    merged: list[RecognizerResult] = []
    group: list[RecognizerResult] = []
    group_end = -1

    def close_group():
        best = _best_label(group)
        start = min(r.start for r in group)
        merged.append(RecognizerResult(best.entity_type, start, group_end, best.score))

    for result in sorted(results, key=lambda r: r.start):
        if group and result.start < group_end:  # overlaps the current group
            group.append(result)
            group_end = max(group_end, result.end)
        else:
            if group:
                close_group()
            group = [result]
            group_end = result.end
    if group:
        close_group()
    return merged


def _scan_line(line: str) -> tuple[str, list[Detection]]:
    raw_results = get_analyzer().analyze(
        text=line,
        language="en",
        entities=ENTITIES,
        allow_list=ALLOW_LIST,
        score_threshold=MIN_SCORE,
    )
    results = merge_overlaps(raw_results)

    # The default "replace" operator turns each detection into <ENTITY_TYPE>.
    anonymized = get_anonymizer().anonymize(text=line, analyzer_results=results)

    detections = [Detection(r.entity_type, round(r.score, 2)) for r in results]
    return anonymized.text, detections


def scan_text(text: str) -> ScanResult:
    """
    Detect sensitive information and replace each item with a label such as
    <EMAIL_ADDRESS>. Labels are one-way: the original value is not kept.

    The transcript is scanned line by line. Each line is normally one speaker
    turn, so a detection can never run across into the next turn (spaCy
    otherwise sometimes reads "København V.\\nAI Agent" as one name).
    """
    anonymized_lines: list[str] = []
    all_detections: list[Detection] = []
    for line in text.split("\n"):
        anonymized_line, detections = _scan_line(line)
        anonymized_lines.append(anonymized_line)
        all_detections.extend(detections)
    return ScanResult(anonymized_text="\n".join(anonymized_lines), detections=all_detections)
