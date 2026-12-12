"""Strip phone numbers, PIN codes and street-address wording before any third-party API call.

Used by the Google translation and TTS providers. NLLB and gTTS run here or
send text to Google's free endpoint, so redaction is applied to both as well.
Heuristic: it catches common patterns, not every possible address.
"""
import re

REDACTED_PHONE = "[phone removed]"
REDACTED_ADDRESS = "[address removed]"

# 9+ digits, optionally with +91, spaces, dashes or brackets between them.
_PHONE_RE = re.compile(r"(?<!\d)(?:\+?\d[\d\s()\-]{7,}\d)(?!\d)")
_PIN_RE = re.compile(r"(?<!\d)\d{6}(?!\d)")
# Address marker plus up to four following words (e.g. "Flat 4B, MG Road").
# Words like "house" or "block" only count when a number follows them, so "block print" is kept.
_ADDRESS_RE = re.compile(
    r"(?i)\b(?:(?:flat|plot|house|door|h\.?\s?no\.?)\s*(?:no\.?|#)?\s*\d+[a-z]?"
    r"|(?:street|road|lane|nagar|colony|layout|apartment|apt|pin\s?code|pincode)\b)"
    r"(?:[\s,.#\-]+\S+){0,4}"
)


def redact_sensitive(text: str) -> str:
    if not text:
        return text

    def _phone(m: re.Match) -> str:
        return REDACTED_PHONE if sum(ch.isdigit() for ch in m.group(0)) >= 9 else m.group(0)

    out = _PHONE_RE.sub(_phone, text)
    out = _PIN_RE.sub(REDACTED_ADDRESS, out)
    out = _ADDRESS_RE.sub(REDACTED_ADDRESS, out)
    return out
