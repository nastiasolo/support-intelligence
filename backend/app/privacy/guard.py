"""
Server-side check that runs before EVERY OpenAI request.

The backend does not trust the frontend's claim that a transcript is
anonymized: the frontend could be buggy, the user could have edited the text,
or someone could call the API directly. So we scan the text again here.
"""

import re

from app.privacy.scanner import ENTITIES, Detection, scan_text

# Only OUR OWN labels (e.g. <EMAIL_ADDRESS>) are ignored during the re-scan.
# We deliberately do not ignore any <SOMETHING> pattern: otherwise a name
# could be smuggled through as "<JOHN_SMITH>".
_KNOWN_LABELS = re.compile("|".join(f"<{entity}>" for entity in ENTITIES))


def find_remaining_sensitive_data(text: str) -> list[Detection]:
    """
    Return any sensitive information still present in the text.
    An empty list means the text passed the check.

    Our labels are replaced with a neutral word first, so that e.g.
    "<PERSON>" itself is not mistaken for something sensitive.
    """
    text_without_labels = _KNOWN_LABELS.sub("[redacted]", text)
    return scan_text(text_without_labels).detections
