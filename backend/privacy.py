"""
privacy.py – Review text privacy safeguards.
Redacts emails and phone numbers. Warns about personal data.
"""

import re

EMAIL_PATTERN = re.compile(r"[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}")
PHONE_PATTERN = re.compile(
    r"(\+?\d[\d\s\-\(\)]{7,}\d)"
)

REDACTED_EMAIL = "[EMAIL REDACTED]"
REDACTED_PHONE = "[PHONE REDACTED]"


def redact_text(text: str) -> str:
    """Redact obvious emails and phone numbers from review text."""
    text = EMAIL_PATTERN.sub(REDACTED_EMAIL, text)
    text = PHONE_PATTERN.sub(REDACTED_PHONE, text)
    return text


def redact_reviews(reviews: list[dict]) -> list[dict]:
    """Redact personal data from a list of review dicts."""
    cleaned = []
    for r in reviews:
        cleaned.append(
            {
                "date": r.get("date"),
                "text": redact_text(r.get("text", "")),
            }
        )
    return cleaned


PRIVACY_NOTICE = (
    "Automated redaction may not catch all personal details. "
    "Please remove names, email addresses, and phone numbers before submitting reviews."
)
